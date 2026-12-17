package io.github.roboht.carddemo.xray;

import io.github.roboht.carddemo.trace.FileRequest;
import io.github.roboht.carddemo.trace.FileRequestTrace;
import java.time.Clock;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Keeps the most recent exchanges, each with the record store requests made on its thread. The
 * stand-in reports requests to {@link #onRequest}, which files them under the exchange the thread is
 * running; requests made outside any exchange (the sample data load at start-up) are only counted.
 */
final class XrayRecorder implements FileRequestTrace.Listener {

    private final int capacity;
    private final Clock clock;
    private final AtomicLong ids = new AtomicLong();
    private final AtomicLong unattached = new AtomicLong();
    private final ThreadLocal<Exchange> running = new ThreadLocal<>();
    private final Deque<Exchange> recent = new ArrayDeque<>();

    XrayRecorder(int capacity, Clock clock) {
        this.capacity = capacity;
        this.clock = clock;
    }

    /** Starts an exchange on this thread. */
    Exchange begin(String method, String path) {
        Exchange exchange = new Exchange(ids.incrementAndGet(), clock.instant(), method, path);
        running.set(exchange);
        return exchange;
    }

    /** Ends the thread's exchange and keeps it. */
    void end(Exchange exchange) {
        running.remove();
        synchronized (recent) {
            recent.addLast(exchange);
            while (recent.size() > capacity) {
                recent.removeFirst();
            }
        }
    }

    @Override
    public void onRequest(FileRequest request) {
        Exchange exchange = running.get();
        if (exchange == null) {
            unattached.incrementAndGet();
            return;
        }
        exchange.requests.add(request);
    }

    /** The kept exchanges with an id greater than {@code after}, oldest first, as JSON-ready maps. */
    List<Map<String, Object>> after(long after) {
        List<Map<String, Object>> out = new ArrayList<>();
        synchronized (recent) {
            for (Exchange e : recent) {
                if (e.id > after) {
                    out.add(e.toMap());
                }
            }
        }
        return out;
    }

    /** The id of the newest exchange, 0 when there is none. */
    long lastId() {
        return ids.get();
    }

    long unattachedRequests() {
        return unattached.get();
    }

    void clear() {
        synchronized (recent) {
            recent.clear();
        }
    }
}
