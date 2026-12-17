package io.github.roboht.carddemo.xray;

import io.github.roboht.carddemo.trace.FileRequest;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Turns the raw requests of one exchange into what a reader wants to see. Opens and closes that
 * went normally are left out (the screens open a file for every request). A run of sequential
 * reads in one direction on one file is folded into one entry that says how many records it
 * passed, from which key to which, and whether it reached the end, because a list page browses
 * every key of its file before it shows ten records.
 */
final class Folding {

    private Folding() {}

    static List<Map<String, Object>> fold(List<FileRequest> raw) {
        List<Map<String, Object>> out = new ArrayList<>();
        Map<String, Object> run = null;
        for (FileRequest r : raw) {
            boolean sequential = r.operation().equals("READ-NEXT") || r.operation().equals("READ-PREV");
            if (sequential && run != null && run.get("op").equals(r.operation()) && run.get("cluster").equals(r.cluster())
                    && !Boolean.TRUE.equals(run.get("end"))) {
                extend(run, r);
                continue;
            }
            run = null;
            if (isQuietOpenOrClose(r)) {
                continue;
            }
            if (sequential) {
                run = new LinkedHashMap<>();
                run.put("op", r.operation());
                run.put("cluster", r.cluster());
                run.put("file", fileName(r.path()));
                run.put("count", 0);
                extend(run, r);
                out.add(run);
                continue;
            }
            out.add(single(r));
        }
        return out;
    }

    private static void extend(Map<String, Object> run, FileRequest r) {
        if (r.outcome().equals("END")) {
            run.put("end", true);
            run.putIfAbsent("outcome", "END");
            return;
        }
        if (!r.outcome().equals("OK")) {
            run.put("outcome", r.outcome());
            run.put("end", true);
            return;
        }
        run.put("count", (Integer) run.get("count") + 1);
        run.putIfAbsent("firstKey", Json.bytes(r.key()));
        run.put("lastKey", Json.bytes(r.key()));
        run.put("outcome", "OK");
    }

    private static boolean isQuietOpenOrClose(FileRequest r) {
        return (r.operation().startsWith("OPEN-") || r.operation().equals("CLOSE")) && r.outcome().equals("OK");
    }

    private static Map<String, Object> single(FileRequest r) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("op", r.operation());
        m.put("cluster", r.cluster());
        m.put("file", fileName(r.path()));
        m.put("key", Json.bytes(r.key()));
        m.put("outcome", r.outcome());
        m.put("record", Json.bytes(r.record()));
        m.put("before", Json.bytes(r.before()));
        return m;
    }

    private static String fileName(String path) {
        return path == null ? null : Path.of(path).getFileName().toString();
    }
}
