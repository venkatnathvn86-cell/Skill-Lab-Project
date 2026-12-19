package com.vsc.vehicle_service.service;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.exception.ApiException;
import com.vsc.vehicle_service.model.*;
import com.vsc.vehicle_service.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.util.List;
@Service @Transactional
public class ServiceBookingService {
 private final ServiceBookingRepository repo; private final VehicleRepository vehicles; private final JobCardRepository jobs;
 public ServiceBookingService(ServiceBookingRepository repo,VehicleRepository vehicles,JobCardRepository jobs){this.repo=repo;this.vehicles=vehicles;this.jobs=jobs;}
 private static final Map<BookingStatus,Set<BookingStatus>> TRANSITIONS=Map.of(
   BookingStatus.SCHEDULED,Set.of(BookingStatus.CHECKED_IN,BookingStatus.CONVERTED,BookingStatus.CANCELLED),
   BookingStatus.CHECKED_IN,Set.of(BookingStatus.CONVERTED,BookingStatus.CANCELLED),
   BookingStatus.CONVERTED,Set.of(), BookingStatus.CANCELLED,Set.of());
 public List<BookingResponse> list(String s){var all=(s==null||s.isBlank())?repo.findAll():repo.findByBookingNumberContainingIgnoreCaseOrComplaintContainingIgnoreCase(s,s); return all.stream().map(BookingResponse::from).toList();}
 public BookingResponse get(Long id){return BookingResponse.from(repo.findById(id).orElseThrow(()->ApiException.notFound("Service booking not found: "+id)));}
 public BookingResponse create(BookingRequest r){
   if(repo.existsByBookingNumber(r.bookingNumber())) throw ApiException.duplicate("Duplicate booking number: "+r.bookingNumber());
   validateDates(r); ServiceBooking b=new ServiceBooking(); apply(b,r); b.setBookingStatus(BookingStatus.SCHEDULED); return BookingResponse.from(repo.save(b)); }
 public BookingResponse update(Long id,BookingRequest r){
   ServiceBooking b=repo.findById(id).orElseThrow(()->ApiException.notFound("Service booking not found: "+id));
   if(repo.existsByBookingNumberAndBookingIdNot(r.bookingNumber(),id)) throw ApiException.duplicate("Duplicate booking number");
   validateDates(r); checkTransition(b.getBookingStatus(),r.bookingStatus()); apply(b,r); return BookingResponse.from(repo.save(b)); }
 public void delete(Long id){ServiceBooking b=repo.findById(id).orElseThrow(()->ApiException.notFound("Service booking not found: "+id)); if(jobs.existsByBooking(b)) throw ApiException.badRequest("Booking has a linked job card and cannot be deleted"); repo.delete(b);}
 private void validateDates(BookingRequest r){ if(r.preferredDate().isBefore(r.bookingDate())) throw ApiException.badRequest("Preferred date cannot be before booking date"); }
 private void checkTransition(BookingStatus from,BookingStatus to){ if(from!=to&&!TRANSITIONS.getOrDefault(from,Set.of()).contains(to)) throw ApiException.badRequest("Invalid booking status transition: "+from+" -> "+to); }
 private void apply(ServiceBooking b,BookingRequest r){ b.setBookingNumber(r.bookingNumber()); b.setVehicle(vehicles.findById(r.vehicleId()).orElseThrow(()->ApiException.notFound("Vehicle not found: "+r.vehicleId()))); b.setBookingDate(r.bookingDate()); b.setPreferredDate(r.preferredDate()); b.setComplaint(r.complaint()); b.setBookingStatus(r.bookingStatus()); }
}
