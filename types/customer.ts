export type CustomerStatus='Active'|'Inactive'|'Prospect'|'Lead'|'Archived';
export type Customer={id:string;name:string;email:string;phone:string;company:string;status:CustomerStatus;lastContactDate:string;notes:string;createdAt:string;updatedAt:string;order:number};
export type CustomerInput=Omit<Customer,'id'|'createdAt'|'updatedAt'|'order'>;
