package kz.kayak.bookkeeper.api;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import kz.kayak.bookkeeper.api.dto.AllocationRequest;
import kz.kayak.bookkeeper.api.dto.PaymentAmountRequest;
import kz.kayak.bookkeeper.api.dto.PaymentRequest;
import kz.kayak.bookkeeper.api.dto.PaymentView;
import kz.kayak.bookkeeper.api.dto.PaymentWithAllocationRequest;
import java.time.LocalDate;
import kz.kayak.bookkeeper.api.dto.PaymentJournalView;
import kz.kayak.bookkeeper.domain.PaymentMethod;
import kz.kayak.bookkeeper.service.PaymentJournalService;
import kz.kayak.bookkeeper.service.PaymentService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Учёт тренировок", description = "Абонементы, тарифы и оплаты каяк-клуба")
public class PaymentController {
    private final PaymentService paymentService;
    private final PaymentJournalService paymentJournalService;

    public PaymentController(PaymentService paymentService, PaymentJournalService paymentJournalService) {
        this.paymentService = paymentService;
        this.paymentJournalService = paymentJournalService;
    }

    @Operation(summary = "Зарегистрировать платёж")
    @PostMapping("/payments")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentView payment(@Valid @RequestBody PaymentRequest body) {
        return paymentService.createPayment(body);
    }

    @Operation(summary = "Зарегистрировать платёж и распределить его одной операцией")
    @PostMapping("/payments/with-allocation")
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentView paymentWithAllocation(@Valid @RequestBody PaymentWithAllocationRequest body) {
        return paymentService.createPaymentWithAllocation(body);
    }

    @Operation(summary = "Распределить платёж по начислению")
    @PostMapping("/payments/{id}/allocations")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void allocate(@Parameter(description = "Идентификатор платежа") @PathVariable long id, @Valid @RequestBody AllocationRequest body) {
        paymentService.allocatePayment(id, body);
    }

    @Operation(summary = "Распределить свободную сумму платежа по старейшим неоплаченным начислениям", responses = {
            @ApiResponse(responseCode = "200", description = "Платёж с новыми распределениями"),
            @ApiResponse(responseCode = "404", description = "Платёж не найден"),
            @ApiResponse(responseCode = "409", description = "Нет свободной суммы или неоплаченных начислений")
    })
    @PostMapping("/payments/{id}/auto-allocate")
    public PaymentView autoAllocate(@Parameter(description = "Идентификатор платежа") @PathVariable long id) {
        return paymentService.autoAllocate(id);
    }

    @Operation(summary = "Журнал оплат за период", description = "Все платежи с фильтром по датам (включительно), способу оплаты и каякеру. Итоги: поступления по способам оплаты, нераспределённый остаток и сумма начислений за тот же период.")
    @GetMapping("/payments")
    public PaymentJournalView journal(@RequestParam(required = false) LocalDate from,
                                      @RequestParam(required = false) LocalDate to,
                                      @RequestParam(required = false) PaymentMethod method,
                                      @RequestParam(required = false) Long personId) {
        return paymentJournalService.journal(from, to, method, personId);
    }

    @Operation(summary = "Изменить сумму, дату и комментарий платежа", responses = {
            @ApiResponse(responseCode = "200", description = "Обновлённый платёж"),
            @ApiResponse(responseCode = "400", description = "Некорректная сумма, дата или комментарий длиннее 1000 символов"),
            @ApiResponse(responseCode = "404", description = "Платёж не найден"),
            @ApiResponse(responseCode = "409", description = "Сумма меньше уже распределённой суммы")
    })
    @PatchMapping("/payments/{id}")
    public PaymentView editAmount(@PathVariable long id, @Valid @RequestBody PaymentAmountRequest body) {
        return paymentService.editPaymentAmount(id, body);
    }

    @Operation(summary = "Отменить распределение платежа", responses = {
            @ApiResponse(responseCode = "204", description = "Распределение отменено, сумма снова доступна для распределения"),
            @ApiResponse(responseCode = "404", description = "Платёж или его распределение не найдены")
    })
    @DeleteMapping("/payments/{paymentId}/allocations/{allocationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelAllocation(@PathVariable long paymentId, @PathVariable long allocationId) {
        paymentService.cancelAllocation(paymentId, allocationId);
    }
}
