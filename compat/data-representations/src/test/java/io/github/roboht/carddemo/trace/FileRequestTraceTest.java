package io.github.roboht.carddemo.trace;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.mechanicalorchard.data.representations.vsam.ReadDirection;
import com.mechanicalorchard.data.representations.vsam.VsamClusterDefinition;
import com.mechanicalorchard.data.representations.vsam.VsamSqliteClusterAdmin;
import com.mechanicalorchard.data.representations.vsam.VsamSqliteFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** The trace reports each request with the record it read or wrote, and the record a change replaced. */
class FileRequestTraceTest {

    @TempDir
    Path dir;

    private String path;
    private final List<FileRequest> seen = new ArrayList<>();

    @BeforeEach
    void setUp() throws Exception {
        path = dir.resolve("acct.sqlite").toString();
        try (VsamSqliteClusterAdmin admin = VsamSqliteClusterAdmin.open(path)) {
            admin.defineCluster(VsamClusterDefinition.builder("ACCTDAT").primaryKey("pk", 0, 3).build());
        }
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openOutput("ACCTDAT");
            file.write(bytes("001balance=10"));
            file.write(bytes("002balance=20"));
        }
        FileRequestTrace.listen(seen::add);
    }

    @AfterEach
    void tearDown() {
        FileRequestTrace.listen(null);
    }

    private static byte[] bytes(String s) {
        return s.getBytes(StandardCharsets.ISO_8859_1);
    }

    private static String text(byte[] b) {
        return b == null ? null : new String(b, StandardCharsets.ISO_8859_1);
    }

    @Test
    void aRewriteIsReportedWithTheRecordItReplaced() throws Exception {
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openIO("ACCTDAT");
            file.readAt(bytes("001"));
            file.rewrite(bytes("001balance=99"));
        }
        List<String> ops = seen.stream().map(FileRequest::operation).toList();
        assertEquals(List.of("OPEN-IO", "READ", "REWRITE", "CLOSE"), ops);
        FileRequest rewrite = seen.get(2);
        assertEquals("ACCTDAT", rewrite.cluster());
        assertEquals("001", text(rewrite.key()));
        assertEquals("001balance=10", text(rewrite.before()));
        assertEquals("001balance=99", text(rewrite.record()));
        assertEquals("OK", rewrite.outcome());
    }

    @Test
    void aReadOfAMissingKeyIsReportedAsNotFound() throws Exception {
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("ACCTDAT");
            assertNull(file.readAt(bytes("777")));
        }
        FileRequest read = seen.get(1);
        assertEquals("READ", read.operation());
        assertEquals("NOT-FOUND", read.outcome());
        assertNull(read.record());
    }

    @Test
    void aDuplicateWriteIsReportedAsDuplicate() throws Exception {
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openIO("ACCTDAT");
            try {
                file.write(bytes("002balance=00"));
            } catch (Exception expected) {
                // the screens turn this into "duplicate record"
            }
        }
        FileRequest write = seen.get(1);
        assertEquals("WRITE", write.operation());
        assertEquals("DUPLICATE", write.outcome());
        assertEquals("002balance=20", text(write.before()));
    }

    @Test
    void sequentialReadsAreReportedOneByOneWithTheEndOfTheFile() throws Exception {
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("ACCTDAT");
            file.startBegin();
            while (file.read(ReadDirection.NEXT) != null) {
                // read to the end
            }
        }
        List<String> ops = seen.stream().map(r -> r.operation() + ":" + r.outcome()).toList();
        assertEquals(List.of("OPEN-INPUT:OK", "START-BEGIN:OK", "READ-NEXT:OK", "READ-NEXT:OK", "READ-NEXT:END", "CLOSE:OK"), ops);
        assertTrue(seen.stream().allMatch(r -> r.path().endsWith("acct.sqlite")));
    }

    @Test
    void nothingIsReportedWhenNobodyListens() throws Exception {
        FileRequestTrace.listen(null);
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("ACCTDAT");
            file.readAt(bytes("001"));
        }
        assertTrue(seen.isEmpty());
    }

    @Test
    void aListenerThatFailsDoesNotFailTheRequest() throws Exception {
        FileRequestTrace.listen(r -> {
            throw new IllegalStateException("listener broke");
        });
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("ACCTDAT");
            assertEquals("001balance=10", text(file.readAt(bytes("001"))));
        }
    }
}
