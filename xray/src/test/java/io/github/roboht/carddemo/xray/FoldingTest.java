package io.github.roboht.carddemo.xray;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import io.github.roboht.carddemo.trace.FileRequest;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class FoldingTest {

    private static FileRequest req(String op, String cluster, String key, String outcome) {
        return new FileRequest("/data/" + cluster.toLowerCase() + ".sqlite", cluster, op,
                key == null ? null : key.getBytes(StandardCharsets.ISO_8859_1), null, null, outcome);
    }

    @Test
    void quietOpensAndClosesAreLeftOutButFailuresStay() {
        List<Map<String, Object>> folded = Folding.fold(List.of(
                req("OPEN-INPUT", "ACCTDAT", null, "OK"),
                req("READ", "ACCTDAT", "00000000002", "OK"),
                req("CLOSE", "ACCTDAT", null, "OK"),
                req("OPEN-IO", "CARDDAT", null, "ERROR: cluster CARDDAT is not defined")));
        assertEquals(2, folded.size());
        assertEquals("READ", folded.get(0).get("op"));
        assertEquals("acctdat.sqlite", folded.get(0).get("file"));
        assertEquals("OPEN-IO", folded.get(1).get("op"));
    }

    @Test
    void aRunOfSequentialReadsIsOneEntryWithItsCountAndKeys() {
        List<FileRequest> raw = new ArrayList<>();
        raw.add(req("START-BEGIN", "TRANSACT", null, "OK"));
        for (int i = 1; i <= 300; i++) {
            raw.add(req("READ-NEXT", "TRANSACT", String.format("%016d", i), "OK"));
        }
        raw.add(req("READ-NEXT", "TRANSACT", null, "END"));
        raw.add(req("READ", "TRANSACT", String.format("%016d", 7), "OK"));
        List<Map<String, Object>> folded = Folding.fold(raw);
        assertEquals(List.of("START-BEGIN", "READ-NEXT", "READ"), folded.stream().map(m -> m.get("op")).toList());
        Map<String, Object> run = folded.get(1);
        assertEquals(300, run.get("count"));
        assertEquals("0000000000000001", run.get("firstKey"));
        assertEquals("0000000000000300", run.get("lastKey"));
        assertEquals(true, run.get("end"));
    }

    @Test
    void readsOnAnotherFileOrInTheOtherDirectionStartANewRun() {
        List<Map<String, Object>> folded = Folding.fold(List.of(
                req("READ-NEXT", "USRSEC", "ADMIN001", "OK"),
                req("READ-NEXT", "USRSEC", "ADMIN002", "OK"),
                req("READ-PREV", "USRSEC", "ADMIN001", "OK"),
                req("READ-NEXT", "ACCTDAT", "00000000001", "OK")));
        assertEquals(3, folded.size());
        assertEquals(2, folded.get(0).get("count"));
        assertEquals(1, folded.get(1).get("count"));
        assertNull(folded.get(0).get("end"));
    }

    @Test
    void recordsSurviveAsJsonByteForByte() {
        byte[] record = {0x41, (byte) 0xC1, 0x00, 0x7B, (byte) 0xFF};
        String json = Json.write(Map.of("record", Json.bytes(record)));
        assertEquals("{\"record\":\"A\\u00c1\\u0000{\\u00ff\"}", json);
    }
}
