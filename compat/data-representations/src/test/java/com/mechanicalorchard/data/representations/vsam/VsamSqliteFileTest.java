package com.mechanicalorchard.data.representations.vsam;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.mechanicalorchard.data.representations.common.DataRepresentationException;
import com.mechanicalorchard.data.representations.common.DuplicateKeyException;
import com.mechanicalorchard.data.representations.common.RecordNotFoundException;
import com.mechanicalorchard.data.representations.common.TableNotFoundException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/**
 * The behaviour the CardDemo screens rely on, read from how {@code carddemo.web.data} calls the
 * library: keyed reads that answer null when nothing has the key, writes that refuse a key on file,
 * rewrites and deletes that refuse a missing key, forward and backward reads from either end, input
 * mode that refuses changes, and a load (output) mode whose records are all there after close.
 */
class VsamSqliteFileTest {

    private static final int RECORD = 12;
    private static final int KEY = 4;

    @TempDir
    Path dir;

    private String path;

    @BeforeEach
    void defineCluster() throws Exception {
        path = dir.resolve("users.sqlite").toString();
        try (VsamSqliteClusterAdmin admin = VsamSqliteClusterAdmin.open(path)) {
            assertFalse(admin.clusterExists("USRSEC"));
            admin.defineCluster(VsamClusterDefinition.builder("USRSEC").primaryKey("pk", 0, KEY).build());
            assertTrue(admin.clusterExists("USRSEC"));
        }
    }

    private static byte[] rec(String key, String rest) {
        String text = key + rest;
        return String.format("%-" + RECORD + "s", text).getBytes(StandardCharsets.ISO_8859_1);
    }

    private static byte[] key(String key) {
        return key.getBytes(StandardCharsets.ISO_8859_1);
    }

    private static String text(byte[] bytes) {
        return bytes == null ? null : new String(bytes, StandardCharsets.ISO_8859_1);
    }

    private void load(String... keys) throws Exception {
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openOutput("USRSEC");
            for (String k : keys) {
                file.write(rec(k, "-" + k.toLowerCase()));
            }
        }
    }

    @Test
    void aKeyedReadFindsTheRecordOrAnswersNull() throws Exception {
        load("AAAA", "BBBB");
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("USRSEC");
            assertEquals(text(rec("BBBB", "-bbbb")), text(file.readAt(key("BBBB"))));
            assertNull(file.readAt(key("CCCC")));
        }
    }

    @Test
    void aWriteOfAKeyOnFileIsADuplicate() throws Exception {
        load("AAAA");
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openIO("USRSEC");
            assertThrows(DuplicateKeyException.class, () -> file.write(rec("AAAA", "again")));
            assertEquals(text(rec("AAAA", "-aaaa")), text(file.readAt(key("AAAA"))));
        }
    }

    @Test
    void rewriteReplacesTheRecordWithTheSameKeyAndRefusesAMissingOne() throws Exception {
        load("AAAA");
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openIO("USRSEC");
            file.rewrite(rec("AAAA", "changed"));
            assertEquals(text(rec("AAAA", "changed")), text(file.readAt(key("AAAA"))));
            assertThrows(RecordNotFoundException.class, () -> file.rewrite(rec("ZZZZ", "nobody")));
        }
    }

    @Test
    void deleteRemovesTheRecordAndRefusesAMissingKey() throws Exception {
        load("AAAA", "BBBB");
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openIO("USRSEC");
            file.delete(key("AAAA"));
            assertNull(file.readAt(key("AAAA")));
            assertThrows(RecordNotFoundException.class, () -> file.delete(key("AAAA")));
        }
    }

    @Test
    void openingAClusterThatIsNotDefinedIsTableNotFound() {
        VsamSqliteFile file = new VsamSqliteFile(path);
        assertThrows(TableNotFoundException.class, () -> file.open("ACCTDAT"));
        file.close();
    }

    @Test
    void inputModeRefusesChanges() throws Exception {
        load("AAAA");
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("USRSEC");
            assertThrows(DataRepresentationException.class, () -> file.write(rec("BBBB", "x")));
            assertThrows(DataRepresentationException.class, () -> file.rewrite(rec("AAAA", "x")));
            assertThrows(DataRepresentationException.class, () -> file.delete(key("AAAA")));
        }
    }

    @Test
    void readingForwardFromTheBeginningReturnsEveryRecordInKeyOrderThenNull() throws Exception {
        load("CCCC", "AAAA", "BBBB");
        List<String> keys = new ArrayList<>();
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("USRSEC");
            file.startBegin();
            for (byte[] r = file.read(ReadDirection.NEXT); r != null; r = file.read(ReadDirection.NEXT)) {
                keys.add(text(r).substring(0, KEY));
            }
            assertNull(file.read(ReadDirection.NEXT));
        }
        assertEquals(List.of("AAAA", "BBBB", "CCCC"), keys);
    }

    @Test
    void readingBackwardFromTheEndReturnsEveryRecordInReverseKeyOrder() throws Exception {
        load("AAAA", "CCCC", "BBBB");
        List<String> keys = new ArrayList<>();
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("USRSEC");
            file.startEnd();
            for (byte[] r = file.read(ReadDirection.PREVIOUS); r != null; r = file.read(ReadDirection.PREVIOUS)) {
                keys.add(text(r).substring(0, KEY));
            }
        }
        assertEquals(List.of("CCCC", "BBBB", "AAAA"), keys);
    }

    @Test
    void keysAreOrderedByUnsignedBytes() throws Exception {
        // 0xC1 (an upper-case A in EBCDIC, an accented letter in ISO 8859-1) sorts after every ASCII byte.
        byte[] high = rec("ÁAAA", "");
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openOutput("USRSEC");
            file.write(high);
            file.write(rec("0000", ""));
            file.write(rec("zzzz", ""));
        }
        List<String> keys = new ArrayList<>();
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("USRSEC");
            file.startBegin();
            for (byte[] r = file.read(ReadDirection.NEXT); r != null; r = file.read(ReadDirection.NEXT)) {
                keys.add(text(r).substring(0, KEY));
            }
        }
        assertEquals(List.of("0000", "zzzz", "ÁAAA"), keys);
    }

    @Test
    void recordsWrittenInLoadModeAreAllThereAfterClose() throws Exception {
        List<String> keys = new ArrayList<>();
        for (int i = 0; i < 300; i++) {
            keys.add(String.format("%04d", i));
        }
        load(keys.toArray(String[]::new));
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.open("USRSEC");
            assertArrayEquals(rec("0299", "-0299"), file.readAt(key("0299")));
        }
    }

    @Test
    void aDeletedClusterIsNoLongerDefined() throws Exception {
        try (VsamSqliteClusterAdmin admin = VsamSqliteClusterAdmin.open(path)) {
            admin.deleteCluster("USRSEC");
            assertFalse(admin.clusterExists("USRSEC"));
        }
        VsamSqliteFile file = new VsamSqliteFile(path);
        assertThrows(TableNotFoundException.class, () -> file.open("USRSEC"));
        file.close();
    }

    @Test
    void aRecordShorterThanItsKeyIsRefused() throws Exception {
        try (VsamSqliteFile file = new VsamSqliteFile(path)) {
            file.openIO("USRSEC");
            assertThrows(DataRepresentationException.class, () -> file.write(new byte[] {1, 2}));
        }
    }
}
