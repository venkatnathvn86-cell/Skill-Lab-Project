package com.vsc.vehicle_service.controller;
import com.vsc.vehicle_service.service.DashboardService;
import org.springframework.web.bind.annotation.*;
@RestController @RequestMapping("/api/dashboard")
public class DashboardController {
 private final DashboardService service;
 public DashboardController(DashboardService s){service=s;}
 @GetMapping("/summary") public DashboardService.Dashboard summary(){return service.summary();}
}
