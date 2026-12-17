package io.github.roboht.carddemo.xray;

import io.github.roboht.carddemo.trace.FileRequest;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * One HTTP request to the screens (usually one key press) and the record store requests it made.
 * Filled in on the request's thread while it runs, then kept read-only by the {@link XrayRecorder}.
 */
final class Exchange {

    final long id;
    final Instant at;
    final String method;
    final String path;
    final List<FileRequest> requests = new ArrayList<>();
    long millis;
    int status;
    String location;
    String key;
    Map<String, String> fields = Map.of();

    Exchange(long id, Instant at, String method, String path) {
        this.id = id;
        this.at = at;
        this.method = method;
        this.path = path;
    }

    /** The exchange as JSON-ready maps, with runs of sequential reads folded into one entry. */
    Map<String, Object> toMap() {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", id);
        m.put("at", at.toString());
        m.put("ms", millis);
        m.put("method", method);
        m.put("path", path);
        m.put("key", key);
        m.put("fields", fields.isEmpty() ? null : fields);
        m.put("status", status);
        m.put("location", location);
        m.put("requests", Folding.fold(requests));
        return m;
    }
}
