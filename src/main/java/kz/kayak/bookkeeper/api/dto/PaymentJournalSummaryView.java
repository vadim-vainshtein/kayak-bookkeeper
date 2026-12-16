package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Итоги журнала оплат за выбранный период")
public record PaymentJournalSummaryView(
        @Schema(description = "Количество платежей") int count,
        @Schema(description = "Получено всего") long received,
        @Schema(description = "Получено наличными") long cash,
        @Schema(description = "Получено переводом") long transfer,
        @Schema(description = "Получено другим способом") long other,
        @Schema(description = "Не распределено из платежей периода") long unallocated,
        @Schema(description = "Начислено за тот же период (по дате начисления, без фильтра по способу оплаты)") long charged
) {
}
