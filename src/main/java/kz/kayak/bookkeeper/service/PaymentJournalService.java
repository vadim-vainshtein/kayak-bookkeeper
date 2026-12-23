package kz.kayak.bookkeeper.service;

import jakarta.transaction.Transactional;
import kz.kayak.bookkeeper.api.dto.PaymentAllocationView;
import kz.kayak.bookkeeper.api.dto.PaymentJournalEntryView;
import kz.kayak.bookkeeper.api.dto.PaymentJournalSummaryView;
import kz.kayak.bookkeeper.api.dto.PaymentJournalView;
import kz.kayak.bookkeeper.domain.Charge;
import kz.kayak.bookkeeper.domain.Payment;
import kz.kayak.bookkeeper.domain.PaymentAllocation;
import kz.kayak.bookkeeper.domain.PaymentMethod;
import kz.kayak.bookkeeper.repository.ChargeRepository;
import kz.kayak.bookkeeper.repository.PaymentAllocationRepository;
import kz.kayak.bookkeeper.repository.PaymentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Lists payments of all people for a period, with cash totals by payment method. */
@Service
public class PaymentJournalService {
    private static final Logger log = LoggerFactory.getLogger(PaymentJournalService.class);
    private final PaymentRepository payments;
    private final PaymentAllocationRepository allocations;
    private final ChargeRepository charges;

    public PaymentJournalService(PaymentRepository payments, PaymentAllocationRepository allocations, ChargeRepository charges) {
        this.payments = payments;
        this.allocations = allocations;
        this.charges = charges;
    }

    @Transactional
    public PaymentJournalView journal(LocalDate from, LocalDate to, PaymentMethod method, Long personId) {
        if (from != null && to != null && from.isAfter(to))
            throw new DomainException("Дата начала периода не может быть позже даты окончания.");
        Map<Long, List<PaymentAllocation>> allocationsByPayment = allocations.findAllEager()
                .collect(Collectors.groupingBy(allocation -> allocation.getPayment().getId()));
        List<PaymentJournalEntryView> entries = payments.findAll().stream()
                .filter(payment -> inPeriod(payment.getPaidAt(), from, to))
                .filter(payment -> method == null || payment.getMethod() == method)
                .filter(payment -> personId == null || personId.equals(payment.getPerson().getId()))
                .sorted(Comparator.comparing(Payment::getPaidAt).thenComparing(Payment::getId).reversed())
                .map(payment -> entry(payment, allocationsByPayment.getOrDefault(payment.getId(), List.of())))
                .toList();
        long charged = charges.findAllEager()
                .filter(charge -> inPeriod(charge.getChargedAt(), from, to))
                .filter(charge -> personId == null || personId.equals(charge.getPerson().getId()))
                .mapToLong(Charge::getAmount).sum();
        log.info("------");
        PaymentJournalSummaryView summary = new PaymentJournalSummaryView(entries.size(),
                entries.stream().mapToLong(PaymentJournalEntryView::amount).sum(),
                total(entries, PaymentMethod.CASH), total(entries, PaymentMethod.TRANSFER), total(entries, PaymentMethod.OTHER),
                entries.stream().mapToLong(PaymentJournalEntryView::unallocated).sum(), charged);
        return new PaymentJournalView(from, to, summary, entries);
    }

    private static boolean inPeriod(LocalDate date, LocalDate from, LocalDate to) {
        return (from == null || !date.isBefore(from)) && (to == null || !date.isAfter(to));
    }

    private static long total(List<PaymentJournalEntryView> entries, PaymentMethod method) {
        return entries.stream().filter(entry -> entry.method() == method).mapToLong(PaymentJournalEntryView::amount).sum();
    }

    private static PaymentJournalEntryView entry(Payment payment, List<PaymentAllocation> paymentAllocations) {
        List<PaymentAllocationView> views = paymentAllocations.stream()
                .sorted(Comparator.comparing(PaymentAllocation::getId))
                .map(allocation -> new PaymentAllocationView(allocation.getId(), allocation.getCharge().getId(),
                        allocation.getCharge().getDescription(), allocation.getAmount()))
                .toList();
        long allocated = views.stream().mapToLong(PaymentAllocationView::amount).sum();
        return new PaymentJournalEntryView(payment.getId(), payment.getPerson().getId(), payment.getPerson().getFullName(),
                payment.getAmount(), payment.getPaidAt(), payment.getMethod(), payment.getNote(), allocated,
                payment.getAmount() - allocated, views);
    }
}
