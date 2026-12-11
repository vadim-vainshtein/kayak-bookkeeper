package kz.kayak.bookkeeper.api.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;
import kz.kayak.bookkeeper.domain.PaymentMethod;

@Schema(description = "Платёж в журнале оплат")
public record PaymentJournalEntryView(
        Long id,
        Long personId,
        String personName,
        long amount,
        LocalDate paidAt,
        PaymentMethod method,
        String note,
        long allocated,
        long unallocated,
        List<PaymentAllocationView> allocations
) {
}
