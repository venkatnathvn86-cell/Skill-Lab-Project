package com.vsc.vehicle_service.exception;
public class ApiException extends RuntimeException {
 private final int status;
 public ApiException(int status,String m){super(m);this.status=status;}
 public int getStatus(){return status;}
 public static ApiException notFound(String m){return new ApiException(404,m);}
 public static ApiException duplicate(String m){return new ApiException(409,m);}
 public static ApiException badRequest(String m){return new ApiException(400,m);}
}
