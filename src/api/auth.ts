/**
 * 认证相关接口：登录、注册、短信验证码、微信登录
 */
import { post } from './axios-init.js';

/** 密码登录 */
export const Login = (data: { code: string; password: string }) =>
  post('/UserInfo/login', data);

/** 短信验证码登录 */
export const SmsLogin = (data: { phone: string; code: string }) =>
  post('/UserInfo/smsLogin', data);

/** 发送短信验证码 */
export const SendSmsCode = (data: { phone: string; scene: string; wechat_openid?: string }) =>
  post('/UserInfo/sendSmsCode', data);

/** 用户注册 */
export const Register = (data: {
  username: string;
  code: string;
  password: string;
  phone: string;
}) => post('/UserInfo/register', data);

/** 刷新 token */
export const RefreshToken = (data: { refreshToken: string }) =>
  post('/UserInfo/refreshToken', data);

/** 微信登录（获取微信授权code后调用） */
export const WechatLogin = (data: { code: string }) =>
  post('/UserInfo/wechatLogin', data);

/** 绑定手机号（微信登录后绑定） */
export const BindPhone = (data: { phone: string; smsCode: string; openId: string }) =>
  post('/UserInfo/bindPhone', data);
