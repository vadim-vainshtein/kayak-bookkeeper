package kz.kayak.bookkeeper.service;

import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import java.time.LocalDate;
import kz.kayak.bookkeeper.api.dto.ManualChargeRequest;
import kz.kayak.bookkeeper.api.dto.PaymentWithAllocationRequest;
import kz.kayak.bookkeeper.api.dto.PersonRequest;
import kz.kayak.bookkeeper.domain.PaymentMethod;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import static org.assertj.core.api.Assertions.assertThat;

/** The number of SQL queries behind the payment journal must not depend on the number of people. */
@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@Transactional
class PaymentJournalQueryCountTest {
    private static final LocalDate DAY = LocalDate.of(2026, 11, 10);

    @Autowired PersonService people;
    @Autowired ChargeService charges;
    @Autowired PaymentService payments;
    @Autowired PaymentJournalService paymentJournalService;
    @Autowired EntityManager entityManager;
    @Autowired EntityManagerFactory entityManagerFactory;

    @Test
    void queryCountDoesNotGrowWithPeople() {
        addPayersAndDebtors(5);
        long forFive = queriesForJournal(5);
        addPayersAndDebtors(15);
        long forTwenty = queriesForJournal(20);

        System.out.printf("Journal queries: 5 payers = %d, 20 payers = %d%n", forFive, forTwenty);
        assertThat(forTwenty).isEqualTo(forFive);
    }

    private void addPayersAndDebtors(int count) {
        for (int i = 0; i < count; i++) {
            var person = people.createPerson(new PersonRequest("Гребец " + i, null, null));
            var charge = charges.createManualCharge(new ManualChargeRequest(person.id(), 500, DAY, "Тренировка", null));
            payments.createPaymentWithAllocation(new PaymentWithAllocationRequest(
                    person.id(), 500, DAY, PaymentMethod.CASH, null, charge.id(), 500L));
            var debtor = people.createPerson(new PersonRequest("Должник " + i, null, null));
            charges.createManualCharge(new ManualChargeRequest(debtor.id(), 700, DAY, "Не оплачено", null));
        }
    }

    private long queriesForJournal(int expectedPayments) {
        // Without flush and clear the entities would come from the persistence context, hiding the queries.
        entityManager.flush();
        entityManager.clear();
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.clear();
        var view = paymentJournalService.journal(DAY, DAY, null, null);
        assertThat(view.payments()).hasSize(expectedPayments);
        assertThat(view.summary().unallocated()).isZero();
        return statistics.getPrepareStatementCount();
    }
}
