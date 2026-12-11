package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;
import kz.kayak.bookkeeper.domain.PaymentMethod;

@Schema(description = "Платёж и необязательное распределение на одно начисление либо автоматически по старейшим долгам; сохраняются одной транзакцией")
public record PaymentWithAllocationRequest(
        @NotNull Long personId,
        @Positive long amount,
        @NotNull LocalDate paidAt,
        @NotNull PaymentMethod method,
        String note,
        Long chargeId,
        @Positive Long allocationAmount,
        @Schema(description = "Распределить по неоплаченным начислениям, начиная со старейшего") Boolean autoAllocate
) {
    public PaymentWithAllocationRequest(Long personId, long amount, java.time.LocalDate paidAt, PaymentMethod method,
                                        String note, Long chargeId, Long allocationAmount) {
        this(personId, amount, paidAt, method, note, chargeId, allocationAmount, null);
    }

    public boolean autoAllocateRequested() { return Boolean.TRUE.equals(autoAllocate); }
}
