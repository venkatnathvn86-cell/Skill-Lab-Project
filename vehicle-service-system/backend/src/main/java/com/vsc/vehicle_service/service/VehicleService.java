package com.vsc.vehicle_service.service;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.exception.ApiException;
import com.vsc.vehicle_service.model.Vehicle;
import com.vsc.vehicle_service.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
@Service @Transactional
public class VehicleService {
 private final VehicleRepository repo; private final CustomerRepository customers; private final ServiceBookingRepository bookings;
 public VehicleService(VehicleRepository repo,CustomerRepository customers,ServiceBookingRepository bookings){this.repo=repo;this.customers=customers;this.bookings=bookings;}
 public List<VehicleResponse> list(String s){ var all=(s==null||s.isBlank())?repo.findAll():repo.findByRegistrationNumberContainingIgnoreCaseOrMakeContainingIgnoreCase(s,s); return all.stream().map(VehicleResponse::from).toList();}
 public VehicleResponse get(Long id){return VehicleResponse.from(repo.findById(id).orElseThrow(()->ApiException.notFound("Vehicle not found: "+id)));}
 public VehicleResponse create(VehicleRequest r){
   String reg=r.registrationNumber().trim().toUpperCase();
   if(repo.existsByRegistrationNumber(reg)) throw ApiException.duplicate("Duplicate vehicle registration number: "+reg);
   Vehicle v=new Vehicle(); apply(v,r,reg); return VehicleResponse.from(repo.save(v)); }
 public VehicleResponse update(Long id,VehicleRequest r){
   Vehicle v=repo.findById(id).orElseThrow(()->ApiException.notFound("Vehicle not found: "+id));
   String reg=r.registrationNumber().trim().toUpperCase();
   if(repo.existsByRegistrationNumberAndVehicleIdNot(reg,id)) throw ApiException.duplicate("Duplicate vehicle registration number: "+reg);
   apply(v,r,reg); return VehicleResponse.from(repo.save(v)); }
 public void delete(Long id){ Vehicle v=repo.findById(id).orElseThrow(()->ApiException.notFound("Vehicle not found: "+id)); if(bookings.countByVehicle(v)>0) throw ApiException.badRequest("Vehicle has linked bookings and cannot be deleted"); repo.delete(v); }
 private void apply(Vehicle v,VehicleRequest r,String reg){
   v.setRegistrationNumber(reg);v.setMake(r.make());v.setModel(r.model());v.setYear(r.year());v.setFuelType(r.fuelType());v.setOdometerReading(r.odometerReading());
   v.setCustomer(customers.findById(r.customerId()).orElseThrow(()->ApiException.notFound("Customer not found: "+r.customerId()))); }
}
