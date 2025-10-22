package com.taskifyApplication.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageOptions;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.io.ByteArrayInputStream;
import java.io.FileInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

@Configuration
public class GoogleCloudStorageConfig {

    @Value("${spring.cloud.gcp.project-id}")
    private String projectId;

    @Value("${gcs.credentials.base64:}")
    private String credentialsBase64;

    @Value("${spring.cloud.gcp.credentials.location:}")
    private String credentialsLocation;

    @Bean
    @Profile("prod")
    public Storage storageFromBase64() throws IOException {
        if (credentialsBase64 == null || credentialsBase64.isEmpty()) {
            throw new IllegalStateException("GCS_CREDENTIALS_BASE64 environment variable is not set");
        }

        // Decodificar Base64
        byte[] decodedCredentials = Base64.getDecoder().decode(credentialsBase64);

        // Criar GoogleCredentials a partir do JSON decodificado
        GoogleCredentials credentials = GoogleCredentials.fromStream(
            new ByteArrayInputStream(decodedCredentials)
        );

        // Criar Storage com as credenciais
        return StorageOptions.newBuilder()
                .setProjectId(projectId)
                .setCredentials(credentials)
                .build()
                .getService();
    }

    @Bean
    @Profile("!prod")
    public Storage storageFromFile() throws IOException {
        // Para desenvolvimento, usa o arquivo local
        if (credentialsLocation == null || credentialsLocation.isEmpty()) {
            throw new IllegalStateException("spring.cloud.gcp.credentials.location is not configured for development");
        }

        if (credentialsLocation.startsWith("classpath:")) {
            String filePath = credentialsLocation.replace("classpath:", "");
            if (!filePath.startsWith("/")) {
                filePath = "/" + filePath;
            }
            var inputStream = getClass().getResourceAsStream(filePath);
            if (inputStream == null) {
                throw new IllegalStateException("Could not find credentials file in classpath: " + filePath);
            }
            return StorageOptions.newBuilder()
                    .setProjectId(projectId)
                    .setCredentials(GoogleCredentials.fromStream(inputStream))
                    .build()
                    .getService();
        } else {
            return StorageOptions.newBuilder()
                    .setProjectId(projectId)
                    .setCredentials(GoogleCredentials.fromStream(
                        new FileInputStream(credentialsLocation)
                    ))
                    .build()
                    .getService();
        }
    }
}
