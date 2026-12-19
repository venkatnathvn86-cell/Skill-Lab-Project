package com.vsc.vehicle_service.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.vsc.vehicle_service.model.*;
public interface ServiceBookingRepository extends JpaRepository<ServiceBooking,Long> { boolean existsByBookingNumber(String v); boolean existsByBookingNumberAndBookingIdNot(String v,Long id); java.util.List<ServiceBooking> findByBookingNumberContainingIgnoreCaseOrComplaintContainingIgnoreCase(String a,String b); long countByBookingStatus(BookingStatus s); long countByVehicle(Vehicle v); java.util.List<ServiceBooking> findTop5ByOrderByPreferredDateAsc(); }
