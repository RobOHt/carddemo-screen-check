package io.github.roboht.carddemo.xray;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Wraps every request to the screens in an {@link Exchange}: the method and path, the key pressed
 * and the fields sent (read after the screen has handled them, so nothing is consumed early), the
 * answer's status and redirect, and the record store requests made meanwhile. Static files and the
 * x-ray's own addresses are left alone. Passwords sent are masked, as the page itself never shows
 * them; the sealed page state is not kept.
 */
final class XrayFilter extends OncePerRequestFilter {

    private static final Set<String> NOT_FIELDS = Set.of("state", "key", "from");
    private static final Set<String> SECRET_FIELDS = Set.of("PASSWD");

    private final XrayRecorder recorder;

    XrayFilter(XrayRecorder recorder) {
        this.recorder = recorder;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = path(request);
        return path.startsWith("/__xray") || path.startsWith("/css/") || path.startsWith("/js/")
                || path.equals("/favicon.svg") || path.equals("/favicon.ico") || path.equals("/error");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long started = System.nanoTime();
        Exchange exchange = recorder.begin(request.getMethod(), path(request));
        try {
            chain.doFilter(request, response);
        } finally {
            exchange.millis = (System.nanoTime() - started) / 1_000_000;
            exchange.status = response.getStatus();
            exchange.location = response.getHeader("Location");
            if ("POST".equalsIgnoreCase(request.getMethod())) {
                exchange.key = request.getParameter("key");
                exchange.fields = fields(request);
            }
            recorder.end(exchange);
        }
    }

    private static Map<String, String> fields(HttpServletRequest request) {
        Map<String, String> fields = new LinkedHashMap<>();
        request.getParameterMap().forEach((name, values) -> {
            if (NOT_FIELDS.contains(name) || values.length == 0) {
                return;
            }
            String value = values[0];
            fields.put(name, SECRET_FIELDS.contains(name.toUpperCase(Locale.ROOT)) ? mask(value) : value);
        });
        return fields;
    }

    private static String mask(String value) {
        return value == null ? null : "*".repeat(value.length());
    }

    private static String path(HttpServletRequest request) {
        String path = request.getServletPath() + (request.getPathInfo() == null ? "" : request.getPathInfo());
        return path.isEmpty() ? "/" : path;
    }
}
