package com.vsc.vehicle_service.dto;
import com.vsc.vehicle_service.model.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
public class Dtos {
 public record CustomerRequest(@NotBlank(message="Customer code is required") @Size(max=30) String customerCode,
   @NotBlank(message="Full name is required") @Size(max=100) String fullName,
   @NotBlank(message="Phone is required") @Pattern(regexp="^[0-9+ -]{10,20}$",message="Invalid phone") String phone,
   @NotBlank(message="Email is required") @Email(message="Invalid email") @Size(max=120) String email,
   @Size(max=255) String address){}
 public record CustomerResponse(Long customerId,String customerCode,String fullName,String phone,String email,String address){
   public static CustomerResponse from(Customer c){return new CustomerResponse(c.getCustomerId(),c.getCustomerCode(),c.getFullName(),c.getPhone(),c.getEmail(),c.getAddress());} }
 public record VehicleRequest(@NotBlank @Size(max=20) String registrationNumber,@NotBlank @Size(max=50) String make,@NotBlank @Size(max=50) String model,
   @NotNull @Min(1980) @Max(2100) Integer year,@NotNull FuelType fuelType,@NotNull Long customerId,@NotNull @Min(0) Integer odometerReading){}
 public record VehicleResponse(Long vehicleId,String registrationNumber,String make,String model,Integer year,FuelType fuelType,Long customerId,String customerName,Integer odometerReading){
   public static VehicleResponse from(Vehicle v){return new VehicleResponse(v.getVehicleId(),v.getRegistrationNumber(),v.getMake(),v.getModel(),v.getYear(),v.getFuelType(),v.getCustomer().getCustomerId(),v.getCustomer().getFullName(),v.getOdometerReading());} }
 public record BookingRequest(@NotBlank @Size(max=30) String bookingNumber,@NotNull Long vehicleId,@NotNull LocalDate bookingDate,@NotNull LocalDate preferredDate,
   @NotBlank @Size(max=500) String complaint,@NotNull BookingStatus bookingStatus){}
 public record BookingResponse(Long bookingId,String bookingNumber,Long vehicleId,String vehicleRegistrationNumber,String customerName,LocalDate bookingDate,LocalDate preferredDate,String complaint,BookingStatus bookingStatus){
   public static BookingResponse from(ServiceBooking b){return new BookingResponse(b.getBookingId(),b.getBookingNumber(),b.getVehicle().getVehicleId(),b.getVehicle().getRegistrationNumber(),b.getVehicle().getCustomer().getFullName(),b.getBookingDate(),b.getPreferredDate(),b.getComplaint(),b.getBookingStatus());} }
 public record TechnicianRequest(@NotBlank @Size(max=30) String technicianCode,@NotBlank @Size(max=100) String fullName,@NotBlank @Size(max=80) String skillArea,
   @NotBlank @Pattern(regexp="^[0-9+ -]{10,20}$",message="Invalid phone") String phone,@NotNull AvailabilityStatus availabilityStatus){}
 public record TechnicianResponse(Long technicianId,String technicianCode,String fullName,String skillArea,String phone,AvailabilityStatus availabilityStatus){
   public static TechnicianResponse from(Technician t){return new TechnicianResponse(t.getTechnicianId(),t.getTechnicianCode(),t.getFullName(),t.getSkillArea(),t.getPhone(),t.getAvailabilityStatus());} }
 public record JobCardRequest(@NotBlank @Size(max=30) String jobCardNumber,@NotNull Long bookingId,Long technicianId,@NotNull LocalDate openedDate,@NotNull LocalDate promisedDate,
   @NotNull @DecimalMin(value="0.0",inclusive=true,message="Labour estimate cannot be negative") BigDecimal labourEstimate,@NotNull JobStatus jobStatus,@Size(max=1000) String completionNotes){}
 public record JobCardResponse(Long jobCardId,String jobCardNumber,Long bookingId,String bookingNumber,Long technicianId,String technicianName,String vehicleRegistrationNumber,LocalDate openedDate,LocalDate promisedDate,BigDecimal labourEstimate,JobStatus jobStatus,String completionNotes){
   public static JobCardResponse from(JobCard j){return new JobCardResponse(j.getJobCardId(),j.getJobCardNumber(),j.getBooking().getBookingId(),j.getBooking().getBookingNumber(),j.getTechnician()==null?null:j.getTechnician().getTechnicianId(),j.getTechnician()==null?null:j.getTechnician().getFullName(),j.getBooking().getVehicle().getRegistrationNumber(),j.getOpenedDate(),j.getPromisedDate(),j.getLabourEstimate(),j.getJobStatus(),j.getCompletionNotes());} }
}
