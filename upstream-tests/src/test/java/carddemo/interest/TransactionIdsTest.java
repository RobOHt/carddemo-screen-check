package carddemo.interest;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

/**
 * docs/known-differences.md, "Counters that run out of digits": after 999,999 "the original starts
 * again at 000000, so later ids repeat earlier ones. The Java keeps counting, and every id stays
 * unique."
 *
 * <p>TransactionIds.next() keeps counting, with {@code %06d} after a ten-character run date, so from
 * the millionth id on an id has 17 characters. The id goes into TRAN-ID, a 16-character field
 * (CVTRA05Y {@code PIC X(16)}, TransactionLayout {@code new AlphaNumeric(16, "")}), and next()'s own
 * Javadoc says "the transaction record keeps the id's first 16 characters". These tests apply that
 * to the published class and count what the transaction file would hold.
 */
class TransactionIdsTest {

    private static final String RUN_DATE = "2022071800";
    private static final int TRAN_ID_LENGTH = 16;

    /** What a PIC X(16) field keeps of a longer value: its first 16 characters. */
    private static String asStored(String id) {
        return id.length() > TRAN_ID_LENGTH ? id.substring(0, TRAN_ID_LENGTH) : id;
    }

    @Test
    void theFirst999999IdsAreSixDigitSequenceNumbersAndAllDifferent() {
        TransactionIds ids = new TransactionIds(RUN_DATE);
        Map<String, Integer> seen = new HashMap<>();
        for (int n = 1; n <= 999_999; n++) {
            String id = ids.next();
            assertEquals(TRAN_ID_LENGTH, id.length());
            seen.putIfAbsent(id, n);
        }
        assertEquals(999_999, seen.size());
    }

    @Test
    void theMillionthIdAsStoredIsTheHundredThousandthId() {
        TransactionIds ids = new TransactionIds(RUN_DATE);
        Map<String, Integer> firstIssued = new HashMap<>();
        List<String> repeats = new ArrayList<>();
        for (int n = 1; n <= 1_000_010; n++) {
            String stored = asStored(ids.next());
            Integer earlier = firstIssued.putIfAbsent(stored, n);
            if (earlier != null) {
                repeats.add(n + " repeats " + earlier + " as " + stored);
            }
        }
        assertEquals("1000000 repeats 100000 as 2022071800100000", repeats.get(0));
        // Ids 1,000,000 to 1,000,009 all become 2022071800100000; 1,000,010 becomes the 100,001st.
        assertEquals(11, repeats.size());
        assertEquals("1000010 repeats 100001 as 2022071800100001", repeats.get(10));
        assertEquals(1_000_010 - 11, firstIssued.size());
    }
}
