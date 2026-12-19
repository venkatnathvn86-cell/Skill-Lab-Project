package com.vsc.vehicle_service.model;
import jakarta.persistence.*;
@Entity @Table(name="technicians",uniqueConstraints=@UniqueConstraint(columnNames="technician_code"))
public class Technician {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="technician_id") private Long technicianId;
 @Column(name="technician_code",nullable=false,length=30) private String technicianCode;
 @Column(nullable=false,length=100) private String fullName;
 @Column(name="skill_area",nullable=false,length=80) private String skillArea;
 @Column(nullable=false,length=20) private String phone;
 @Enumerated(EnumType.STRING) @Column(name="availability_status",nullable=false,length=20) private AvailabilityStatus availabilityStatus;
 public Long getTechnicianId(){return technicianId;} public void setTechnicianId(Long v){technicianId=v;}
 public String getTechnicianCode(){return technicianCode;} public void setTechnicianCode(String v){technicianCode=v;}
 public String getFullName(){return fullName;} public void setFullName(String v){fullName=v;}
 public String getSkillArea(){return skillArea;} public void setSkillArea(String v){skillArea=v;}
 public String getPhone(){return phone;} public void setPhone(String v){phone=v;}
 public AvailabilityStatus getAvailabilityStatus(){return availabilityStatus;} public void setAvailabilityStatus(AvailabilityStatus v){availabilityStatus=v;}
}
