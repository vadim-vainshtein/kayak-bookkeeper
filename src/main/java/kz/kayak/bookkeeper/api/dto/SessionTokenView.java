package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;

@Schema(description = "Токен входа для веб-интерфейса; передаётся как Authorization: Bearer <token>")
public record SessionTokenView(String token, Instant expiresAt, UserAccountView account) { }
