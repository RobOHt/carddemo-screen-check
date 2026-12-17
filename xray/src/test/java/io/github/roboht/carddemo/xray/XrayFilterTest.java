package io.github.roboht.carddemo.xray;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import io.github.roboht.carddemo.trace.FileRequest;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class XrayFilterTest {

    private final XrayRecorder recorder = new XrayRecorder(10, Clock.systemUTC());
    private final XrayFilter filter = new XrayFilter(recorder);

    @Test
    @SuppressWarnings("unchecked")
    void aKeyPressIsKeptWithItsFieldsItsAnswerAndTheRequestsMadeMeanwhile() throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("POST", "/signon");
        request.setServletPath("/signon");
        request.addParameter("state", "sealed-state-not-kept");
        request.addParameter("key", "ENTER");
        request.addParameter("USERID", "user0001");
        request.addParameter("PASSWD", "password");
        MockHttpServletResponse response = new MockHttpServletResponse();
        MockFilterChain chain = new MockFilterChain() {
            @Override
            public void doFilter(jakarta.servlet.ServletRequest req, jakarta.servlet.ServletResponse res) {
                recorder.onRequest(new FileRequest("/data/usrsec.sqlite", "USRSEC", "READ",
                        "USER0001".getBytes(StandardCharsets.ISO_8859_1), null, null, "OK"));
                ((MockHttpServletResponse) res).setStatus(302);
                ((MockHttpServletResponse) res).setHeader("Location", "/menu");
            }
        };

        filter.doFilter(request, response, chain);

        List<Map<String, Object>> kept = recorder.after(0);
        assertEquals(1, kept.size());
        Map<String, Object> exchange = kept.get(0);
        assertEquals("POST", exchange.get("method"));
        assertEquals("/signon", exchange.get("path"));
        assertEquals("ENTER", exchange.get("key"));
        assertEquals(302, exchange.get("status"));
        assertEquals("/menu", exchange.get("location"));
        Map<String, String> fields = (Map<String, String>) exchange.get("fields");
        assertEquals("user0001", fields.get("USERID"));
        assertEquals("********", fields.get("PASSWD"));
        assertNull(fields.get("state"));
        List<Map<String, Object>> requests = (List<Map<String, Object>>) exchange.get("requests");
        assertEquals("USER0001", requests.get(0).get("key"));
    }

    @Test
    void staticFilesAndTheXrayItselfAreNotRecorded() throws Exception {
        for (String path : List.of("/css/carddemo.css", "/js/keys.js", "/__xray/api/exchanges", "/favicon.svg")) {
            MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
            request.setServletPath(path);
            filter.doFilter(request, new MockHttpServletResponse(), new MockFilterChain());
        }
        assertTrue(recorder.after(0).isEmpty());
    }

    @Test
    void requestsOutsideAnyExchangeAreOnlyCounted() {
        recorder.onRequest(new FileRequest("/data/usrsec.sqlite", "USRSEC", "WRITE", null, null, null, "OK"));
        assertEquals(1, recorder.unattachedRequests());
        assertTrue(recorder.after(0).isEmpty());
    }
}
