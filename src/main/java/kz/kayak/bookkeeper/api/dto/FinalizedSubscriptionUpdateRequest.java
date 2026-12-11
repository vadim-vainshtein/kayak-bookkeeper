package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "Полное редактирование рассчитанного, но ещё не завершённого абонемента")
public record FinalizedSubscriptionUpdateRequest(
        @NotEmpty List<@NotNull LocalDateTime> startsAt,
        @NotEmpty @Size(max = 8) List<@jakarta.validation.Valid MemberRequest> members,
        @NotNull @Min(1) @Max(8) Integer capacity,
        @Size(max = 255) String title,
        @Size(max = 1000) String description,
        @Schema(description = "Подтверждает изменение начислений с уже распределёнными оплатами") boolean confirmAllocatedPayments,
        @Schema(description = "Необязательно. Идентификаторы существующих тренировок в том же порядке, что и startsAt; null — новая тренировка. "
                + "Позволяет перенести тренировку на другую дату, сохранив её посещения и разовые начисления гостей. "
                + "Без этого поля тренировки сопоставляются по дате и времени.")
        List<Long> sessionIds
) {
    public FinalizedSubscriptionUpdateRequest(
            List<LocalDateTime> startsAt,
            List<MemberRequest> members,
            Integer capacity,
            String title,
            String description,
            boolean confirmAllocatedPayments) {
        this(startsAt, members, capacity, title, description, confirmAllocatedPayments, null);
    }
}
