package com.vsc.vehicle_service.controller;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.service.TechnicianService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/technicians")
public class TechnicianController {
 private final TechnicianService service;
 public TechnicianController(TechnicianService service){this.service=service;}
 @GetMapping public List<TechnicianResponse> list(@RequestParam(required=false) String search){return service.list(search);}
 @GetMapping("/{id}") public TechnicianResponse get(@PathVariable Long id){return service.get(id);}
 @PostMapping public ResponseEntity<TechnicianResponse> create(@Valid @RequestBody TechnicianRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(service.create(r));}
 @PutMapping("/{id}") public TechnicianResponse update(@PathVariable Long id,@Valid @RequestBody TechnicianRequest r){return service.update(id,r);}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){service.delete(id);return ResponseEntity.noContent().build();}
}
