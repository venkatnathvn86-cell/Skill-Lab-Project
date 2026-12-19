package com.vsc.vehicle_service.service;
import com.vsc.vehicle_service.dto.Dtos.*;
import com.vsc.vehicle_service.exception.ApiException;
import com.vsc.vehicle_service.model.Technician;
import com.vsc.vehicle_service.repository.JobCardRepository;
import com.vsc.vehicle_service.repository.TechnicianRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
@Service @Transactional
public class TechnicianService {
 private final TechnicianRepository repo; private final JobCardRepository jobs;
 public TechnicianService(TechnicianRepository repo,JobCardRepository jobs){this.repo=repo;this.jobs=jobs;}
 public List<TechnicianResponse> list(String s){var all=(s==null||s.isBlank())?repo.findAll():repo.findByFullNameContainingIgnoreCaseOrSkillAreaContainingIgnoreCase(s,s); return all.stream().map(TechnicianResponse::from).toList();}
 public TechnicianResponse get(Long id){return TechnicianResponse.from(repo.findById(id).orElseThrow(()->ApiException.notFound("Technician not found: "+id)));}
 public TechnicianResponse create(TechnicianRequest r){ if(repo.existsByTechnicianCode(r.technicianCode())) throw ApiException.duplicate("Duplicate technician code: "+r.technicianCode()); Technician t=new Technician(); apply(t,r); return TechnicianResponse.from(repo.save(t));}
 public TechnicianResponse update(Long id,TechnicianRequest r){ Technician t=repo.findById(id).orElseThrow(()->ApiException.notFound("Technician not found: "+id)); if(repo.existsByTechnicianCodeAndTechnicianIdNot(r.technicianCode(),id)) throw ApiException.duplicate("Duplicate technician code"); apply(t,r); return TechnicianResponse.from(repo.save(t));}
 public void delete(Long id){Technician t=repo.findById(id).orElseThrow(()->ApiException.notFound("Technician not found: "+id)); if(jobs.countByTechnician(t)>0) throw ApiException.badRequest("Technician is allocated to job cards and cannot be deleted"); repo.delete(t);}
 private void apply(Technician t,TechnicianRequest r){t.setTechnicianCode(r.technicianCode());t.setFullName(r.fullName());t.setSkillArea(r.skillArea());t.setPhone(r.phone());t.setAvailabilityStatus(r.availabilityStatus());}
}
