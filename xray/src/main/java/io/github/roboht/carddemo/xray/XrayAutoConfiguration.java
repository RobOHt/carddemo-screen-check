package io.github.roboht.carddemo.xray;

import io.github.roboht.carddemo.trace.FileRequestTrace;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Supplier;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.DisposableBean;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.AutoConfiguration;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.boot.web.servlet.ServletRegistrationBean;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Bean;
import org.springframework.core.Ordered;
import org.springframework.core.env.Environment;

/**
 * Switches the x-ray on when {@code carddemo.xray.enabled=true}. Settings:
 *
 * <ul>
 *   <li>{@code carddemo.xray.capacity}: how many exchanges are kept (default 2000);
 *   <li>{@code carddemo.xray.allow-reset}: lets {@code POST /__xray/api/reset} reload the sample
 *       data through the application's own loader (default false; the check runner sets it);
 *   <li>{@code carddemo.xray.ui-dir}: a directory of built explorer pages served at {@code /__xray/};
 *   <li>{@code carddemo.xray.upstream}: the upstream commit the application was built from, shown by
 *       {@code /__xray/api/info}.
 * </ul>
 */
@AutoConfiguration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
@ConditionalOnProperty(prefix = "carddemo.xray", name = "enabled", havingValue = "true")
public class XrayAutoConfiguration {

    private static final Logger log = LoggerFactory.getLogger(XrayAutoConfiguration.class);

    /** Unhooks the recorder from the stand-in's trace when the application stops. */
    static final class Listening implements DisposableBean {
        Listening(XrayRecorder recorder) {
            FileRequestTrace.listen(recorder);
        }

        @Override
        public void destroy() {
            FileRequestTrace.listen(null);
        }
    }

    @Bean
    XrayRecorder xrayRecorder(Environment env) {
        return new XrayRecorder(env.getProperty("carddemo.xray.capacity", Integer.class, 2000), Clock.systemUTC());
    }

    @Bean
    Listening xrayListening(XrayRecorder recorder) {
        log.info("x-ray on: record store requests are kept per key press under /__xray/api/exchanges");
        return new Listening(recorder);
    }

    @Bean
    FilterRegistrationBean<XrayFilter> xrayFilter(XrayRecorder recorder) {
        FilterRegistrationBean<XrayFilter> bean = new FilterRegistrationBean<>(new XrayFilter(recorder));
        bean.setName("carddemoXrayFilter");
        bean.addUrlPatterns("/*");
        // Outermost, so it also sees the requests the application's access filter redirects.
        bean.setOrder(Ordered.HIGHEST_PRECEDENCE);
        return bean;
    }

    @Bean
    ServletRegistrationBean<XrayApiServlet> xrayApi(XrayRecorder recorder, Environment env, ApplicationContext context) {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("application", "aws-carddemo-web, unmodified");
        info.put("upstream", env.getProperty("carddemo.xray.upstream", "unknown"));
        info.put("recordStore", "data-representations 6.6.4 stand-in (io.github.roboht.carddemo)");
        info.put("clock", env.getProperty("carddemo.clock.fixed-instant", "system"));
        Supplier<Long> reset = env.getProperty("carddemo.xray.allow-reset", Boolean.class, false) ? () -> reload(context) : null;
        ServletRegistrationBean<XrayApiServlet> bean = new ServletRegistrationBean<>(new XrayApiServlet(recorder, info, reset),
                "/__xray/api/*");
        bean.setName("carddemoXrayApi");
        return bean;
    }

    @Bean
    @ConditionalOnProperty(prefix = "carddemo.xray", name = "ui-dir")
    ServletRegistrationBean<UiServlet> xrayUi(Environment env) {
        Path dir = Path.of(env.getRequiredProperty("carddemo.xray.ui-dir"));
        if (!Files.isDirectory(dir)) {
            log.warn("carddemo.xray.ui-dir {} is not a directory; the explorer is not served", dir);
        }
        ServletRegistrationBean<UiServlet> bean = new ServletRegistrationBean<>(new UiServlet(dir), "/__xray/*");
        bean.setName("carddemoXrayUi");
        return bean;
    }

    /** Runs the application's own sample data loader again and returns how long it took. */
    private static long reload(ApplicationContext context) {
        long started = System.nanoTime();
        Object loader = context.getBean("sampleDataLoader");
        try {
            ((ApplicationRunner) loader).run(null);
        } catch (Exception e) {
            throw new IllegalStateException("the sample data could not be reloaded", e);
        }
        return (System.nanoTime() - started) / 1_000_000;
    }
}
