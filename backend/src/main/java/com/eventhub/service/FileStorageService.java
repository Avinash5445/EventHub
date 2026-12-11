package com.eventhub.service;

import com.eventhub.exception.BadRequestException;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Comparator;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

@Service
public class FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(FileStorageService.class);
    private static final String URL_PREFIX = "/uploads/";
    private static final Map<String, String> ALLOWED_TYPES = Map.of(
            "image/png", "png",
            "image/jpeg", "jpg",
            "image/webp", "webp"
    );

    private final Path root;

    public FileStorageService(@Value("${app.storage.upload-dir}") String uploadDir) {
        this.root = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @PostConstruct
    void init() {
        try {
            Files.createDirectories(root);
        } catch (IOException e) {
            throw new IllegalStateException("Could not create upload directory: " + root, e);
        }
    }

    public Path getRoot() {
        return root;
    }

    /**
     * Stores an image under uploads/{subDirectory}/ with a server-generated name.
     * Returns the public URL path (e.g. /uploads/logos/uuid.png).
     */
    public String storeImage(MultipartFile file, String subDirectory) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Image file is required");
        }

        String extension = ALLOWED_TYPES.get(file.getContentType());
        if (extension == null) {
            throw new BadRequestException("Only PNG, JPEG or WebP images are allowed");
        }

        try {
            if (!hasValidSignature(file, extension)) {
                throw new BadRequestException("File content does not match an allowed image type");
            }

            Path directory = root.resolve(subDirectory).normalize();
            if (!directory.startsWith(root)) {
                throw new BadRequestException("Invalid upload location");
            }
            Files.createDirectories(directory);

            String filename = UUID.randomUUID() + "." + extension;
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, directory.resolve(filename));
            }
            return URL_PREFIX + subDirectory + "/" + filename;
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store uploaded file", e);
        }
    }

    public void deleteQuietly(String publicUrl) {
        if (publicUrl == null || !publicUrl.startsWith(URL_PREFIX)) {
            return;
        }
        Path target = root.resolve(publicUrl.substring(URL_PREFIX.length())).normalize();
        if (!target.startsWith(root)) {
            return;
        }
        try {
            Files.deleteIfExists(target);
        } catch (IOException e) {
            log.warn("Could not delete file {}", target, e);
        }
    }

    /**
     * Recursively deletes a sub-folder of the upload root (e.g. "event-pages/12").
     * Never deletes the root itself or anything outside it.
     */
    public void deleteDirectoryQuietly(String relativeDirectory) {
        Path target = root.resolve(relativeDirectory).normalize();
        if (!target.startsWith(root) || target.equals(root) || !Files.isDirectory(target)) {
            return;
        }
        try (Stream<Path> paths = Files.walk(target)) {
            paths.sorted(Comparator.reverseOrder()).forEach(path -> {
                try {
                    Files.deleteIfExists(path);
                } catch (IOException e) {
                    log.warn("Could not delete {}", path, e);
                }
            });
        } catch (IOException e) {
            log.warn("Could not delete directory {}", target, e);
        }
    }

    private boolean hasValidSignature(MultipartFile file, String extension) throws IOException {
        byte[] h = new byte[12];
        int read;
        try (InputStream in = file.getInputStream()) {
            read = in.readNBytes(h, 0, 12);
        }
        if (read < 12) {
            return false;
        }
        switch (extension) {
            case "png":
                return (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G';
            case "jpg":
                return (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF;
            case "webp":
                return h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                        && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P';
            default:
                return false;
        }
    }
}