package com.taskifyApplication.config;

import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Description;
import org.thymeleaf.spring6.SpringTemplateEngine;
import org.thymeleaf.templateresolver.ClassLoaderTemplateResolver;
import org.thymeleaf.templatemode.TemplateMode;

import java.nio.charset.StandardCharsets;

@Configuration
@Slf4j
public class ThymeleafConfig {

    @Bean
    @Description("Thymeleaf template resolver for email templates")
    public ClassLoaderTemplateResolver emailTemplateResolver() {
        ClassLoaderTemplateResolver templateResolver = new ClassLoaderTemplateResolver();
        templateResolver.setPrefix("templates/"); // Use ClassLoader path (no classpath: prefix)
        templateResolver.setSuffix(".html");
        templateResolver.setTemplateMode(TemplateMode.HTML);
        templateResolver.setCharacterEncoding(StandardCharsets.UTF_8.name());
        templateResolver.setCacheable(true); // Enable cache for production
        templateResolver.setOrder(1);
        templateResolver.setCheckExistence(true);

        log.info("Thymeleaf ClassLoaderTemplateResolver configured with prefix: templates/");

        return templateResolver;
    }

    @Bean(name = "templateEngine")
    @Description("Thymeleaf template engine for email processing")
    public SpringTemplateEngine templateEngine() {
        SpringTemplateEngine templateEngine = new SpringTemplateEngine();
        templateEngine.setTemplateResolver(emailTemplateResolver());

        log.info("Thymeleaf template engine configured successfully with ClassLoaderTemplateResolver");

        return templateEngine;
    }
}
