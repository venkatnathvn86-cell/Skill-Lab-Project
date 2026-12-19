package com.vsc.vehicle_service.model;
import jakarta.persistence.*;
import java.time.LocalDate;
@Entity @Table(name="service_bookings",uniqueConstraints=@UniqueConstraint(columnNames="booking_number"))
public class ServiceBooking {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="booking_id") private Long bookingId;
 @Column(name="booking_number",nullable=false,length=30) private String bookingNumber;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="vehicle_id",nullable=false) private Vehicle vehicle;
 @Column(name="booking_date",nullable=false) private LocalDate bookingDate;
 @Column(name="preferred_date",nullable=false) private LocalDate preferredDate;
 @Column(nullable=false,length=500) private String complaint;
 @Enumerated(EnumType.STRING) @Column(name="booking_status",nullable=false,length=20) private BookingStatus bookingStatus;
 public Long getBookingId(){return bookingId;} public void setBookingId(Long v){bookingId=v;}
 public String getBookingNumber(){return bookingNumber;} public void setBookingNumber(String v){bookingNumber=v;}
 public Vehicle getVehicle(){return vehicle;} public void setVehicle(Vehicle v){vehicle=v;}
 public LocalDate getBookingDate(){return bookingDate;} public void setBookingDate(LocalDate v){bookingDate=v;}
 public LocalDate getPreferredDate(){return preferredDate;} public void setPreferredDate(LocalDate v){preferredDate=v;}
 public String getComplaint(){return complaint;} public void setComplaint(String v){complaint=v;}
 public BookingStatus getBookingStatus(){return bookingStatus;} public void setBookingStatus(BookingStatus v){bookingStatus=v;}
}
