package com.vsc.vehicle_service.model;
import jakarta.persistence.*;
@Entity @Table(name="customers",uniqueConstraints=@UniqueConstraint(columnNames="customer_code"))
public class Customer {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="customer_id") private Long customerId;
 @Column(name="customer_code",nullable=false,length=30) private String customerCode;
 @Column(nullable=false,length=100) private String fullName;
 @Column(nullable=false,length=20) private String phone;
 @Column(nullable=false,length=120) private String email;
 @Column(length=255) private String address;
 public Long getCustomerId(){return customerId;} public void setCustomerId(Long v){customerId=v;}
 public String getCustomerCode(){return customerCode;} public void setCustomerCode(String v){customerCode=v;}
 public String getFullName(){return fullName;} public void setFullName(String v){fullName=v;}
 public String getPhone(){return phone;} public void setPhone(String v){phone=v;}
 public String getEmail(){return email;} public void setEmail(String v){email=v;}
 public String getAddress(){return address;} public void setAddress(String v){address=v;}
}
