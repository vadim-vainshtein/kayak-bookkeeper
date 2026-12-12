package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Запрос токена входа")
public record SessionTokenRequest(@Schema(description = "Запомнить на этом устройстве: 30 дней вместо 12 часов") Boolean remember) {
    public boolean rememberRequested() { return Boolean.TRUE.equals(remember); }
}
