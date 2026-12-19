package com.vsc.vehicle_service.controller;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/customers")
public class CustomerController {
 private final CustomerService service;
 public CustomerController(CustomerService service){this.service=service;}
 @GetMapping public List<CustomerResponse> list(@RequestParam(required=false) String search){return service.list(search);}
 @GetMapping("/{id}") public CustomerResponse get(@PathVariable Long id){return service.get(id);}
 @PostMapping public ResponseEntity<CustomerResponse> create(@Valid @RequestBody CustomerRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(service.create(r));}
 @PutMapping("/{id}") public CustomerResponse update(@PathVariable Long id,@Valid @RequestBody CustomerRequest r){return service.update(id,r);}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){service.delete(id);return ResponseEntity.noContent().build();}
}
