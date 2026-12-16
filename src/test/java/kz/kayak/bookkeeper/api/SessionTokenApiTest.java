package kz.kayak.bookkeeper.api;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import kz.kayak.bookkeeper.security.SessionTokenService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SessionTokenApiTest {
    private static final String ADMIN = "Basic YWRtaW46dGVzdC1hZG1pbi1wYXNzd29yZA==";
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private JsonNode issue(boolean remember) throws Exception {
        String body = mvc.perform(post("/api/auth/token").header(HttpHeaders.AUTHORIZATION, ADMIN)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"remember\":" + remember + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.account.login").value("admin"))
                .andReturn().getResponse().getContentAsString();
        return json.readTree(body);
    }

    @Test
    void tokenAuthenticatesUntilRevokedAndCannotMintAnotherToken() throws Exception {
        String token = issue(false).get("token").asText();
        assertThat(token).hasSizeGreaterThan(30).doesNotContain("admin");
        String bearer = "Bearer " + token;
        mvc.perform(get("/api/people").header(HttpHeaders.AUTHORIZATION, bearer)).andExpect(status().isOk());
        mvc.perform(post("/api/auth/token").header(HttpHeaders.AUTHORIZATION, bearer)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/auth/token").header(HttpHeaders.AUTHORIZATION, bearer)).andExpect(status().isNoContent());
        mvc.perform(get("/api/people").header(HttpHeaders.AUTHORIZATION, bearer)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/people").header(HttpHeaders.AUTHORIZATION, "Bearer made-up")).andExpect(status().isUnauthorized());
    }

    @Test
    void rememberedTokensLastLongerButStillExpire() throws Exception {
        Instant shortExpiry = Instant.parse(issue(false).get("expiresAt").asText());
        Instant longExpiry = Instant.parse(issue(true).get("expiresAt").asText());
        assertThat(Duration.between(shortExpiry, longExpiry)).isGreaterThan(Duration.ofDays(20));

        var clock = new MutableClock(Instant.parse("2026-12-01T00:00:00Z"));
        var tokens = new SessionTokenService(clock, Duration.ofHours(12), Duration.ofDays(30));
        String brief = tokens.issue("admin", false).token();
        String remembered = tokens.issue("admin", true).token();
        clock.now = clock.now.plus(Duration.ofHours(13));
        assertThat(tokens.loginFor(brief)).isEmpty();
        assertThat(tokens.loginFor(remembered)).contains("admin");
        clock.now = clock.now.plus(Duration.ofDays(30));
        assertThat(tokens.loginFor(remembered)).isEmpty();
    }

    @Test
    void passwordChangeSignsOutOtherSessionsButKeepsTheCurrentOne() throws Exception {
        String current = "Bearer " + issue(false).get("token").asText();
        String other = "Bearer " + issue(true).get("token").asText();
        mvc.perform(put("/api/account/password").header(HttpHeaders.AUTHORIZATION, current)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"test-admin-password\",\"newPassword\":\"new-admin-password\"}"))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/account").header(HttpHeaders.AUTHORIZATION, current)).andExpect(status().isOk());
        mvc.perform(get("/api/account").header(HttpHeaders.AUTHORIZATION, other)).andExpect(status().isUnauthorized());
    }

    private static final class MutableClock extends Clock {
        Instant now;
        MutableClock(Instant now) { this.now = now; }
        @Override public ZoneOffset getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(java.time.ZoneId zone) { return this; }
        @Override public Instant instant() { return now; }
    }
}
