package kz.kayak.bookkeeper.repository;
import jakarta.persistence.LockModeType;
import kz.kayak.bookkeeper.domain.*;
import org.springframework.data.jpa.repository.*;
import java.util.*;
import java.util.stream.Stream;

public interface ChargeRepository extends JpaRepository<Charge, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select charge from Charge charge where charge.id=:id")
    Optional<Charge> findWithLockById(Long id);
    List<Charge> findByPerson(Person person);
    // Ids only: loading entities first would let the later lock query return stale cached amounts.
    @Query("select charge.id from Charge charge where charge.person=:person order by charge.chargedAt, charge.id")
    List<Long> idsByPersonOldestFirst(Person person);
    List<Charge> findByChargedAtBetween(java.time.LocalDate from, java.time.LocalDate to);
    List<Charge> findBySubscription(Subscription subscription);
    @Query("select coalesce(sum(a.amount), 0) from PaymentAllocation a where a.charge=:charge")
    long allocatedFor(Charge charge);

    @Query("select c from Charge c join fetch c.person")
    Stream<Charge> findAllEager();
}
