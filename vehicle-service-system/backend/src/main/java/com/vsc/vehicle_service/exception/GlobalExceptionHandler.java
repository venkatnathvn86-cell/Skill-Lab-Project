package com.vsc.vehicle_service.exception;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.util.*;
@RestControllerAdvice
public class GlobalExceptionHandler {
 public record ErrorBody(LocalDateTime timestamp,int status,String error,String message,Map<String,String> fieldErrors){}
 @ExceptionHandler(ApiException.class)
 public ResponseEntity<ErrorBody> handle(ApiException e){
   String err = switch(e.getStatus()){case 404->"Not Found";case 409->"Conflict";default->"Bad Request";};
   return ResponseEntity.status(e.getStatus()).body(new ErrorBody(LocalDateTime.now(),e.getStatus(),err,e.getMessage(),Map.of()));
 }
 @ExceptionHandler(MethodArgumentNotValidException.class)
 public ResponseEntity<ErrorBody> handle(MethodArgumentNotValidException e){
   Map<String,String> fe=new LinkedHashMap<>();
   e.getBindingResult().getFieldErrors().forEach(f->fe.put(f.getField(),f.getDefaultMessage()));
   return ResponseEntity.badRequest().body(new ErrorBody(LocalDateTime.now(),400,"Bad Request","Validation failed",fe));
 }
 @ExceptionHandler(DataIntegrityViolationException.class)
 public ResponseEntity<ErrorBody> handle(DataIntegrityViolationException e){
   return ResponseEntity.status(409).body(new ErrorBody(LocalDateTime.now(),409,"Conflict","This record cannot be deleted or changed because it is linked to other records, or it violates a unique constraint.",Map.of()));
 }
 @ExceptionHandler(Exception.class)
 public ResponseEntity<ErrorBody> handle(Exception e){
   return ResponseEntity.status(500).body(new ErrorBody(LocalDateTime.now(),500,"Internal Server Error",e.getMessage()==null?"Unexpected error":e.getMessage(),Map.of()));
 }
}
