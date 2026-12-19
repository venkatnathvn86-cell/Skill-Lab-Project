package com.vsc.vehicle_service.service;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.exception.ApiException;
import com.vsc.vehicle_service.model.*;
import com.vsc.vehicle_service.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;
import java.util.List;
@Service @Transactional
public class JobCardService {
 private final JobCardRepository repo; private final ServiceBookingRepository bookings; private final TechnicianRepository technicians;
 public JobCardService(JobCardRepository repo,ServiceBookingRepository bookings,TechnicianRepository technicians){this.repo=repo;this.bookings=bookings;this.technicians=technicians;}
 private static final Map<JobStatus,Set<JobStatus>> TRANSITIONS=Map.of(
   JobStatus.OPEN,Set.of(JobStatus.IN_PROGRESS,JobStatus.ON_HOLD),
   JobStatus.IN_PROGRESS,Set.of(JobStatus.ON_HOLD,JobStatus.COMPLETED),
   JobStatus.ON_HOLD,Set.of(JobStatus.IN_PROGRESS),
   JobStatus.COMPLETED,Set.of(JobStatus.DELIVERED),
   JobStatus.DELIVERED,Set.of());
 public List<JobCardResponse> list(String s){var all=(s==null||s.isBlank())?repo.findAll():repo.findByJobCardNumberContainingIgnoreCase(s); return all.stream().map(JobCardResponse::from).toList();}
 public JobCardResponse get(Long id){return JobCardResponse.from(repo.findById(id).orElseThrow(()->ApiException.notFound("Job card not found: "+id)));}
 public JobCardResponse create(JobCardRequest r){
   if(repo.existsByJobCardNumber(r.jobCardNumber())) throw ApiException.duplicate("Duplicate job card number: "+r.jobCardNumber());
   validateCommon(r);
   ServiceBooking b=bookings.findById(r.bookingId()).orElseThrow(()->ApiException.notFound("Service booking not found: "+r.bookingId()));
   if(repo.existsByBooking(b)) throw ApiException.duplicate("Booking already has a job card: "+b.getBookingNumber());
   if(b.getBookingStatus()==BookingStatus.CANCELLED) throw ApiException.badRequest("Cannot create job card for a cancelled booking");
   JobCard j=new JobCard(); apply(j,r,b); j.setJobStatus(JobStatus.OPEN); JobCard saved=repo.save(j);
   b.setBookingStatus(BookingStatus.CONVERTED); bookings.save(b);
   return JobCardResponse.from(saved); }
 public JobCardResponse update(Long id,JobCardRequest r){
   JobCard j=repo.findById(id).orElseThrow(()->ApiException.notFound("Job card not found: "+id));
   if(repo.existsByJobCardNumberAndJobCardIdNot(r.jobCardNumber(),id)) throw ApiException.duplicate("Duplicate job card number");
   validateCommon(r);
   if(j.getJobStatus()!=r.jobStatus()&&!TRANSITIONS.getOrDefault(j.getJobStatus(),Set.of()).contains(r.jobStatus()))
     throw ApiException.badRequest("Invalid job status transition: "+j.getJobStatus()+" -> "+r.jobStatus()+" (allowed: OPEN->IN_PROGRESS->COMPLETED->DELIVERED, IN_PROGRESS<->ON_HOLD)");
   ServiceBooking b=bookings.findById(r.bookingId()).orElseThrow(()->ApiException.notFound("Service booking not found: "+r.bookingId()));
   // allow same booking; if changed, ensure new booking free
   if(!b.getBookingId().equals(j.getBooking().getBookingId())&&repo.existsByBooking(b)) throw ApiException.duplicate("Booking already has a job card");
   apply(j,r,b); return JobCardResponse.from(repo.save(j)); }
 public void delete(Long id){ JobCard j=repo.findById(id).orElseThrow(()->ApiException.notFound("Job card not found: "+id));
   if(j.getJobStatus()==JobStatus.COMPLETED||j.getJobStatus()==JobStatus.DELIVERED) throw ApiException.badRequest("Completed/delivered job cards cannot be deleted");
   repo.deleteById(id); }
 private void validateCommon(JobCardRequest r){
   if(r.labourEstimate()==null||r.labourEstimate().compareTo(BigDecimal.ZERO)<0) throw ApiException.badRequest("Labour estimate cannot be negative");
   if(r.promisedDate().isBefore(r.openedDate())) throw ApiException.badRequest("Promised date cannot be before opened date"); }
 private void apply(JobCard j,JobCardRequest r,ServiceBooking b){
   j.setJobCardNumber(r.jobCardNumber()); j.setBooking(b); j.setOpenedDate(r.openedDate()); j.setPromisedDate(r.promisedDate()); j.setLabourEstimate(r.labourEstimate()); j.setJobStatus(r.jobStatus()); j.setCompletionNotes(r.completionNotes());
   if(r.technicianId()!=null){ Technician t=technicians.findById(r.technicianId()).orElseThrow(()->ApiException.notFound("Technician not found: "+r.technicianId()));
     if(t.getAvailabilityStatus()==AvailabilityStatus.ON_LEAVE) throw ApiException.badRequest("Technician "+t.getFullName()+" is ON_LEAVE and cannot be allocated");
     j.setTechnician(t); } else j.setTechnician(null); }
}
