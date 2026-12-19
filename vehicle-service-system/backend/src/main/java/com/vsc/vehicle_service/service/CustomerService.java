package com.vsc.vehicle_service.service;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.exception.ApiException;
import com.vsc.vehicle_service.model.Customer;
import com.vsc.vehicle_service.repository.CustomerRepository;
import com.vsc.vehicle_service.repository.VehicleRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
@Service @Transactional
public class CustomerService {
 private final CustomerRepository repo; private final VehicleRepository vehicles;
 public CustomerService(CustomerRepository repo,VehicleRepository vehicles){this.repo=repo;this.vehicles=vehicles;}
 public List<CustomerResponse> list(String search){
   var all = (search==null||search.isBlank())?repo.findAll():repo.findByFullNameContainingIgnoreCaseOrCustomerCodeContainingIgnoreCase(search,search);
   return all.stream().map(CustomerResponse::from).toList(); }
 public CustomerResponse get(Long id){return CustomerResponse.from(repo.findById(id).orElseThrow(()->ApiException.notFound("Customer not found: "+id)));}
 public CustomerResponse create(CustomerRequest r){
   if(repo.existsByCustomerCode(r.customerCode())) throw ApiException.duplicate("Duplicate customer code: "+r.customerCode());
   Customer c=new Customer(); apply(c,r); return CustomerResponse.from(repo.save(c)); }
 public CustomerResponse update(Long id,CustomerRequest r){
   Customer c=repo.findById(id).orElseThrow(()->ApiException.notFound("Customer not found: "+id));
   if(!c.getCustomerCode().equals(r.customerCode())&&repo.existsByCustomerCode(r.customerCode())) throw ApiException.duplicate("Duplicate customer code: "+r.customerCode());
   apply(c,r); return CustomerResponse.from(repo.save(c)); }
 public void delete(Long id){ Customer c=repo.findById(id).orElseThrow(()->ApiException.notFound("Customer not found: "+id)); if(vehicles.countByCustomer(c)>0) throw ApiException.badRequest("Customer has linked vehicles and cannot be deleted"); repo.delete(c); }
 private void apply(Customer c,CustomerRequest r){c.setCustomerCode(r.customerCode());c.setFullName(r.fullName());c.setPhone(r.phone());c.setEmail(r.email());c.setAddress(r.address());}
}
