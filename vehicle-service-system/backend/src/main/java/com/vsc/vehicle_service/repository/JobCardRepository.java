package com.vsc.vehicle_service.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.vsc.vehicle_service.model.*;
public interface JobCardRepository extends JpaRepository<JobCard,Long> { boolean existsByJobCardNumber(String v); boolean existsByJobCardNumberAndJobCardIdNot(String v,Long id); boolean existsByBooking(ServiceBooking b); java.util.List<JobCard> findByJobCardNumberContainingIgnoreCase(String a); long countByJobStatus(JobStatus s); java.util.List<JobCard> findByPromisedDateBeforeAndJobStatusNotIn(java.time.LocalDate d,java.util.Collection<JobStatus> s); java.util.List<JobCard> findTop5ByOrderByOpenedDateDesc(); long countByTechnician(Technician t); }
