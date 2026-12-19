package com.vsc.vehicle_service.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import com.vsc.vehicle_service.model.Customer;
public interface CustomerRepository extends JpaRepository<Customer,Long> { boolean existsByCustomerCode(String v); java.util.List<Customer> findByFullNameContainingIgnoreCaseOrCustomerCodeContainingIgnoreCase(String a,String b); }
