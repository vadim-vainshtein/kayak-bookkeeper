package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;

@Schema(description = "Журнал оплат за период")
public record PaymentJournalView(
        LocalDate from,
        LocalDate to,
        PaymentJournalSummaryView summary,
        List<PaymentJournalEntryView> payments
) {
}
