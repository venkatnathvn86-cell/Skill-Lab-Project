package com.vsc.vehicle_service.service;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.model.*;
import com.vsc.vehicle_service.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
@Service @Transactional(readOnly = true)
public class DashboardService {
 private final CustomerRepository customers; private final VehicleRepository vehicles; private final ServiceBookingRepository bookings; private final TechnicianRepository technicians; private final JobCardRepository jobs;
 public DashboardService(CustomerRepository c,VehicleRepository v,ServiceBookingRepository b,TechnicianRepository t,JobCardRepository j){customers=c;vehicles=v;bookings=b;technicians=t;jobs=j;}
 public record Dashboard(long totalCustomers,long totalVehicles,long totalBookings,long totalTechnicians,long totalJobCards,long availableTechnicians,
   Map<String,Long> jobsByStatus,Map<String,Long> bookingsByStatus,BigDecimal totalLabourEstimate,List<JobCardResponse> delayedJobs,List<JobCardResponse> recentJobs,List<BookingResponse> upcomingBookings){}
 public Dashboard summary(){
   Map<String,Long> js=new LinkedHashMap<>(); for(JobStatus s:JobStatus.values()) js.put(s.name(),jobs.countByJobStatus(s));
   Map<String,Long> bs=new LinkedHashMap<>(); for(BookingStatus s:BookingStatus.values()) bs.put(s.name(),bookings.countByBookingStatus(s));
   var delayed=jobs.findByPromisedDateBeforeAndJobStatusNotIn(LocalDate.now(),List.of(JobStatus.COMPLETED,JobStatus.DELIVERED)).stream().map(JobCardResponse::from).toList();
   BigDecimal total=jobs.findAll().stream().map(JobCard::getLabourEstimate).reduce(BigDecimal.ZERO,BigDecimal::add);
   return new Dashboard(customers.count(),vehicles.count(),bookings.count(),technicians.count(),jobs.count(),technicians.countByAvailabilityStatus(AvailabilityStatus.AVAILABLE),js,bs,total,delayed,jobs.findTop5ByOrderByOpenedDateDesc().stream().map(JobCardResponse::from).toList(),bookings.findTop5ByOrderByPreferredDateAsc().stream().map(BookingResponse::from).toList());
 }
}
