package com.vsc.vehicle_service.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.vsc.vehicle_service.model.*;
public interface VehicleRepository extends JpaRepository<Vehicle,Long> { boolean existsByRegistrationNumber(String v); boolean existsByRegistrationNumberAndVehicleIdNot(String v,Long id); java.util.List<Vehicle> findByRegistrationNumberContainingIgnoreCaseOrMakeContainingIgnoreCase(String a,String b); long countByCustomer(Customer c); }
