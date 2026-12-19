package com.vsc.vehicle_service.controller;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.service.ServiceBookingService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/service-bookings")
public class ServiceBookingController {
 private final ServiceBookingService service;
 public ServiceBookingController(ServiceBookingService service){this.service=service;}
 @GetMapping public List<BookingResponse> list(@RequestParam(required=false) String search){return service.list(search);}
 @GetMapping("/{id}") public BookingResponse get(@PathVariable Long id){return service.get(id);}
 @PostMapping public ResponseEntity<BookingResponse> create(@Valid @RequestBody BookingRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(service.create(r));}
 @PutMapping("/{id}") public BookingResponse update(@PathVariable Long id,@Valid @RequestBody BookingRequest r){return service.update(id,r);}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){service.delete(id);return ResponseEntity.noContent().build();}
}
