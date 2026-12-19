package com.vsc.vehicle_service.model;
import jakarta.persistence.*;
@Entity @Table(name="vehicles",uniqueConstraints=@UniqueConstraint(columnNames="registration_number"))
public class Vehicle {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="vehicle_id") private Long vehicleId;
 @Column(name="registration_number",nullable=false,length=20) private String registrationNumber;
 @Column(nullable=false,length=50) private String make;
 @Column(nullable=false,length=50) private String model;
 @Column(nullable=false) private Integer year;
 @Enumerated(EnumType.STRING) @Column(name="fuel_type",nullable=false,length=20) private FuelType fuelType;
 @ManyToOne(fetch=FetchType.LAZY) @JoinColumn(name="customer_id",nullable=false) private Customer customer;
 @Column(name="odometer_reading",nullable=false) private Integer odometerReading;
 public Long getVehicleId(){return vehicleId;} public void setVehicleId(Long v){vehicleId=v;}
 public String getRegistrationNumber(){return registrationNumber;} public void setRegistrationNumber(String v){registrationNumber=v;}
 public String getMake(){return make;} public void setMake(String v){make=v;}
 public String getModel(){return model;} public void setModel(String v){model=v;}
 public Integer getYear(){return year;} public void setYear(Integer v){year=v;}
 public FuelType getFuelType(){return fuelType;} public void setFuelType(FuelType v){fuelType=v;}
 public Customer getCustomer(){return customer;} public void setCustomer(Customer v){customer=v;}
 public Integer getOdometerReading(){return odometerReading;} public void setOdometerReading(Integer v){odometerReading=v;}
}
