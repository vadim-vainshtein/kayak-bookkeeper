package kz.kayak.bookkeeper.repository;

import kz.kayak.bookkeeper.domain.Charge;
import kz.kayak.bookkeeper.domain.Payment;
import kz.kayak.bookkeeper.domain.PaymentAllocation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.stream.Stream;

public interface PaymentAllocationRepository extends JpaRepository<PaymentAllocation, Long> {
    List<PaymentAllocation> findByPayment(Payment payment);

    List<PaymentAllocation> findByChargeIn(List<Charge> charges);

    @Query("select pa from PaymentAllocation pa join fetch pa.payment join fetch pa.payment.person join fetch pa.charge")
    Stream<PaymentAllocation> findAllEager();
}
