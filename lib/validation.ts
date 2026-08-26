import {z} from 'zod';
export const customerSchema=z.object({name:z.string().trim().min(2,'Name is required'),email:z.string().trim().email('Enter a valid email'),phone:z.string().trim().min(7,'Enter a valid phone number').regex(/^[+()\-\s\d]+$/,'Enter a valid phone number'),company:z.string().trim().min(2,'Company is required'),status:z.enum(['Active','Inactive','Prospect','Lead','Archived']),lastContactDate:z.string().min(1,'Last contact date is required'),notes:z.string().max(1000,'Notes are too long')});
export type CustomerFormValues=z.infer<typeof customerSchema>;
