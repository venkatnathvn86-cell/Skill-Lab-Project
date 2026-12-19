package com.vsc.vehicle_service.model;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
@Entity @Table(name="job_cards",uniqueConstraints={@UniqueConstraint(columnNames="job_card_number"),@UniqueConstraint(columnNames="booking_id")})
public class JobCard {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="job_card_id") private Long jobCardId;
 @Column(name="job_card_number",nullable=false,length=30) private String jobCardNumber;
 @OneToOne(fetch=FetchType.LAZY) @JoinColumn(name="booking_id",nullable=false) private ServiceBooking booking;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="technician_id") private Technician technician;
 @Column(name="opened_date",nullable=false) private LocalDate openedDate;
 @Column(name="promised_date",nullable=false) private LocalDate promisedDate;
 @Column(name="labour_estimate",nullable=false,precision=12,scale=2) private BigDecimal labourEstimate;
 @Enumerated(EnumType.STRING) @Column(name="job_status",nullable=false,length=20) private JobStatus jobStatus;
 @Column(name="completion_notes",length=1000) private String completionNotes;
 public Long getJobCardId(){return jobCardId;} public void setJobCardId(Long v){jobCardId=v;}
 public String getJobCardNumber(){return jobCardNumber;} public void setJobCardNumber(String v){jobCardNumber=v;}
 public ServiceBooking getBooking(){return booking;} public void setBooking(ServiceBooking v){booking=v;}
 public Technician getTechnician(){return technician;} public void setTechnician(Technician v){technician=v;}
 public LocalDate getOpenedDate(){return openedDate;} public void setOpenedDate(LocalDate v){openedDate=v;}
 public LocalDate getPromisedDate(){return promisedDate;} public void setPromisedDate(LocalDate v){promisedDate=v;}
 public BigDecimal getLabourEstimate(){return labourEstimate;} public void setLabourEstimate(BigDecimal v){labourEstimate=v;}
 public JobStatus getJobStatus(){return jobStatus;} public void setJobStatus(JobStatus v){jobStatus=v;}
 public String getCompletionNotes(){return completionNotes;} public void setCompletionNotes(String v){completionNotes=v;}
}
