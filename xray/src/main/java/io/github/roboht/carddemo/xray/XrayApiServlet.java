package io.github.roboht.carddemo.xray;

import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;

/**
 * The x-ray's JSON API, under {@code /__xray/api}.
 *
 * <ul>
 *   <li>{@code GET /exchanges?after=N}: the kept exchanges newer than N, oldest first;
 *   <li>{@code GET /info}: what is running (the upstream commit, the stand-in) and the newest id;
 *   <li>{@code POST /reset}: reloads AWS's sample data through the application's own loader, when
 *       {@code carddemo.xray.allow-reset} is true (the check runner uses it between checks).
 * </ul>
 */
final class XrayApiServlet extends HttpServlet {

    private final XrayRecorder recorder;
    private final Map<String, Object> info;
    private final Supplier<Long> reset;

    XrayApiServlet(XrayRecorder recorder, Map<String, Object> info, Supplier<Long> reset) {
        this.recorder = recorder;
        this.info = info;
        this.reset = reset;
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo() == null ? "/" : request.getPathInfo();
        switch (path) {
            case "/exchanges" -> json(response, 200, recorder.after(parseLong(request.getParameter("after"))));
            case "/info" -> {
                Map<String, Object> body = new LinkedHashMap<>(info);
                body.put("lastId", recorder.lastId());
                body.put("requestsOutsideExchanges", recorder.unattachedRequests());
                body.put("resetAllowed", reset != null);
                json(response, 200, body);
            }
            default -> json(response, 404, Map.of("error", "no such address"));
        }
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String path = request.getPathInfo() == null ? "/" : request.getPathInfo();
        if (!path.equals("/reset")) {
            json(response, 404, Map.of("error", "no such address"));
            return;
        }
        if (reset == null) {
            json(response, 403, Map.of("error", "reset is not allowed on this instance"));
            return;
        }
        long millis = reset.get();
        recorder.clear();
        json(response, 200, Map.of("reset", true, "ms", millis, "lastId", recorder.lastId()));
    }

    private static long parseLong(String value) {
        try {
            return value == null ? 0 : Long.parseLong(value);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private static void json(HttpServletResponse response, int status, Object body) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write(Json.write(body));
    }
}
