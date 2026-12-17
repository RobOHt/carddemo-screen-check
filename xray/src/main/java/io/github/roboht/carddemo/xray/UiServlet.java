package io.github.roboht.carddemo.xray;

import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * Serves the explorer's built files from a directory under {@code /__xray/}, so the same pages that
 * show recorded checks on GitHub Pages can also follow a running instance live.
 */
final class UiServlet extends HttpServlet {

    private static final Map<String, String> TYPES = Map.of(
            "html", "text/html; charset=utf-8", "js", "text/javascript; charset=utf-8", "css", "text/css; charset=utf-8",
            "json", "application/json", "svg", "image/svg+xml", "png", "image/png", "webp", "image/webp", "ico", "image/x-icon");

    private final Path root;

    UiServlet(Path root) {
        this.root = root.toAbsolutePath().normalize();
    }

    @Override
    protected void doGet(HttpServletRequest request, HttpServletResponse response) throws IOException {
        String relative = request.getPathInfo() == null || request.getPathInfo().equals("/") ? "index.html"
                : request.getPathInfo().substring(1);
        Path file = root.resolve(relative).normalize();
        if (!file.startsWith(root) || !Files.isRegularFile(file)) {
            file = root.resolve("index.html");
            if (!Files.isRegularFile(file)) {
                response.sendError(404);
                return;
            }
        }
        String name = file.getFileName().toString();
        String extension = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1) : "";
        response.setContentType(TYPES.getOrDefault(extension, "application/octet-stream"));
        response.setHeader("Cache-Control", name.equals("index.html") ? "no-cache" : "max-age=3600");
        Files.copy(file, response.getOutputStream());
    }
}
