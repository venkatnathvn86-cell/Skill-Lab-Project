package com.vsc.vehicle_service.controller;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.service.JobCardService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/job-cards")
public class JobCardController {
 private final JobCardService service;
 public JobCardController(JobCardService service){this.service=service;}
 @GetMapping public List<JobCardResponse> list(@RequestParam(required=false) String search){return service.list(search);}
 @GetMapping("/{id}") public JobCardResponse get(@PathVariable Long id){return service.get(id);}
 @PostMapping public ResponseEntity<JobCardResponse> create(@Valid @RequestBody JobCardRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(service.create(r));}
 @PutMapping("/{id}") public JobCardResponse update(@PathVariable Long id,@Valid @RequestBody JobCardRequest r){return service.update(id,r);}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){service.delete(id);return ResponseEntity.noContent().build();}
}
