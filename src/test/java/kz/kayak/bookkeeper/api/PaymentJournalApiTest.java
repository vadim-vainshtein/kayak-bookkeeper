package kz.kayak.bookkeeper.api;

import java.time.LocalDate;
import kz.kayak.bookkeeper.api.dto.*;
import kz.kayak.bookkeeper.domain.PaymentMethod;
import kz.kayak.bookkeeper.service.BalanceService;
import kz.kayak.bookkeeper.service.ChargeService;
import kz.kayak.bookkeeper.service.PaymentService;
import kz.kayak.bookkeeper.service.PersonService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class PaymentJournalApiTest {
    private static final String ADMIN = "Basic YWRtaW46dGVzdC1hZG1pbi1wYXNzd29yZA==";
    @Autowired MockMvc mvc;
    @Autowired PersonService people;
    @Autowired ChargeService charges;
    @Autowired PaymentService payments;
    @Autowired BalanceService balances;

    @Test
    void journalFiltersByPeriodMethodAndPersonAndTotalsByMethod() throws Exception {
        var person = people.createPerson(new PersonRequest("Журнал оплат", null, null));
        charges.createManualCharge(new ManualChargeRequest(person.id(), 500, LocalDate.of(2026, 11, 5), "В периоде", null));
        charges.createManualCharge(new ManualChargeRequest(person.id(), 900, LocalDate.of(2026, 12, 5), "Вне периода", null));
        payments.createPayment(new PaymentRequest(person.id(), 100, LocalDate.of(2026, 11, 1), PaymentMethod.CASH, "Первая"));
        payments.createPayment(new PaymentRequest(person.id(), 200, LocalDate.of(2026, 11, 30), PaymentMethod.TRANSFER, null));
        payments.createPayment(new PaymentRequest(person.id(), 400, LocalDate.of(2026, 12, 1), PaymentMethod.CASH, null));

        mvc.perform(get("/api/payments").header("Authorization", ADMIN).param("personId", person.id().toString())
                        .param("from", "2026-11-01").param("to", "2026-11-30"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(2))
                .andExpect(jsonPath("$.summary.received").value(300))
                .andExpect(jsonPath("$.summary.cash").value(100))
                .andExpect(jsonPath("$.summary.transfer").value(200))
                .andExpect(jsonPath("$.summary.unallocated").value(300))
                .andExpect(jsonPath("$.summary.charged").value(500))
                .andExpect(jsonPath("$.payments[0].paidAt").value("2026-11-30"))
                .andExpect(jsonPath("$.payments[0].personName").value("Журнал оплат"))
                .andExpect(jsonPath("$.payments[1].note").value("Первая"));

        mvc.perform(get("/api/payments").header("Authorization", ADMIN).param("personId", person.id().toString())
                        .param("method", "CASH"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.count").value(2))
                .andExpect(jsonPath("$.summary.received").value(500));

        mvc.perform(get("/api/payments").header("Authorization", ADMIN).param("from", "2026-12-01").param("to", "2026-11-01"))
                .andExpect(status().isConflict());
    }

    @Test
    void autoAllocationPaysOldestChargesFirstAndKeepsTheRest() throws Exception {
        var person = people.createPerson(new PersonRequest("Автораспределение", null, null));
        var newer = charges.createManualCharge(new ManualChargeRequest(person.id(), 300, LocalDate.of(2026, 11, 10), "Новое", null));
        var older = charges.createManualCharge(new ManualChargeRequest(person.id(), 200, LocalDate.of(2026, 11, 1), "Старое", null));
        var payment = payments.createPayment(new PaymentRequest(person.id(), 350, LocalDate.of(2026, 11, 12), PaymentMethod.CASH, null));

        mvc.perform(post("/api/payments/{id}/auto-allocate", payment.id()).header("Authorization", ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.allocations[0].chargeId").value(older.id()))
                .andExpect(jsonPath("$.allocations[0].amount").value(200))
                .andExpect(jsonPath("$.allocations[1].chargeId").value(newer.id()))
                .andExpect(jsonPath("$.allocations[1].amount").value(150));
        mvc.perform(post("/api/payments/{id}/auto-allocate", payment.id()).header("Authorization", ADMIN))
                .andExpect(status().isConflict());

        var created = mvc.perform(post("/api/payments/with-allocation").header("Authorization", ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"personId\":%d,\"amount\":500,\"paidAt\":\"2026-11-13\",\"method\":\"TRANSFER\",\"autoAllocate\":true}"
                                .formatted(person.id())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.allocations[0].chargeId").value(newer.id()))
                .andExpect(jsonPath("$.allocations[0].amount").value(150));
        var balance = balances.balance(person.id());
        assertThat(balance.charges()).allSatisfy(charge -> assertThat(charge.allocated()).isEqualTo(charge.amount()));
        assertThat(balance.paid()).isEqualTo(850);

        mvc.perform(post("/api/payments/with-allocation").header("Authorization", ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"personId\":%d,\"amount\":10,\"paidAt\":\"2026-11-13\",\"method\":\"CASH\",\"chargeId\":%d,\"allocationAmount\":10,\"autoAllocate\":true}"
                                .formatted(person.id(), older.id())))
                .andExpect(status().isConflict());
    }

    @Test
    void readOnlyUsersCanReadTheJournalButNotAllocate() throws Exception {
        mvc.perform(get("/api/payments")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/payments/1/auto-allocate")).andExpect(status().isUnauthorized());
    }
}
