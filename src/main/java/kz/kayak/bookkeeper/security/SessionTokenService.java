package kz.kayak.bookkeeper.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Expiring login sessions for the browser UI, so the password never has to be kept in the browser.
 * Only SHA-256 hashes of tokens are held, in memory: a restart signs everyone out.
 */
@Service
public class SessionTokenService {
    public record IssuedToken(String token, Instant expiresAt) { }

    private record Session(String login, Instant expiresAt) { }

    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final SecureRandom random = new SecureRandom();
    private final Clock clock;
    private final Duration shortLifetime;
    private final Duration rememberedLifetime;

    public SessionTokenService(Clock clock,
                               @Value("${app.session.lifetime:PT12H}") Duration shortLifetime,
                               @Value("${app.session.remembered-lifetime:P30D}") Duration rememberedLifetime) {
        this.clock = clock;
        this.shortLifetime = shortLifetime;
        this.rememberedLifetime = rememberedLifetime;
    }

    public IssuedToken issue(String login, boolean remember) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant expiresAt = clock.instant().plus(remember ? rememberedLifetime : shortLifetime);
        removeExpired();
        sessions.put(hash(token), new Session(login, expiresAt));
        return new IssuedToken(token, expiresAt);
    }

    public Optional<String> loginFor(String token) {
        if (token == null || token.isBlank()) return Optional.empty();
        String key = hash(token);
        Session session = sessions.get(key);
        if (session == null) return Optional.empty();
        if (!clock.instant().isBefore(session.expiresAt())) {
            sessions.remove(key);
            return Optional.empty();
        }
        return Optional.of(session.login());
    }

    public void revoke(String token) {
        if (token != null) sessions.remove(hash(token));
    }

    /** Signs the user out everywhere except, optionally, the session making the request. */
    public void revokeAllFor(String login, String keepToken) {
        String keep = keepToken == null ? null : hash(keepToken);
        sessions.entrySet().removeIf(entry -> entry.getValue().login().equals(login) && !entry.getKey().equals(keep));
    }

    private void removeExpired() {
        Instant now = clock.instant();
        sessions.values().removeIf(session -> !now.isBefore(session.expiresAt()));
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
