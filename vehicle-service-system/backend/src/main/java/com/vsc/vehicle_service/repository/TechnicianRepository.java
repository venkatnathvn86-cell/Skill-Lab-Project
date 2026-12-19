package com.vsc.vehicle_service.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.vsc.vehicle_service.model.*;
public interface TechnicianRepository extends JpaRepository<Technician,Long> { boolean existsByTechnicianCode(String v); boolean existsByTechnicianCodeAndTechnicianIdNot(String v,Long id); java.util.List<Technician> findByFullNameContainingIgnoreCaseOrSkillAreaContainingIgnoreCase(String a,String b); long countByAvailabilityStatus(AvailabilityStatus s); }
