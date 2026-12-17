package io.github.roboht.carddemo.trace;

/**
 * Where the stand-in reports the requests it carries out. Nothing listens unless something calls
 * {@link #listen}, and then the stand-in also fetches the record a rewrite or delete replaces, so a
 * listener sees before and after. A listener that throws never fails the request.
 */
public final class FileRequestTrace {

    /** Receives each request after it was carried out, on the thread that made it. */
    public interface Listener {
        void onRequest(FileRequest request);
    }

    private static volatile Listener listener;

    private FileRequestTrace() {}

    /** Starts reporting to the listener, or stops when it is null. */
    public static void listen(Listener newListener) {
        listener = newListener;
    }

    /** True while a listener is set. */
    public static boolean active() {
        return listener != null;
    }

    /** Reports one request. Called by the stand-in only. */
    public static void report(FileRequest request) {
        Listener current = listener;
        if (current == null) {
            return;
        }
        try {
            current.onRequest(request);
        } catch (RuntimeException ignored) {
            // an observer must never change what the screens see
        }
    }
}
